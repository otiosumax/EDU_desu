import { delay, http, HttpResponse } from 'msw'
import type { JobResult } from '../api/types'
import { startJob } from './jobs'


// Отчёт детерминирован: проверяем интерфейс, а не парсер XLSX.
function report(dryRun: boolean): JobResult {
  return {
    rows: 12,
    imported: dryRun ? 0 : 9,
    errors: [
      { row: 4, column: 'Код', message: 'Код уже есть у дисциплины «Базы данных».' },
      { row: 7, column: 'Семестр', message: 'Семестр должен быть от 1 до 8.' },
      { row: 9, column: 'Название', message: 'Пустое название.' },
    ],
  }
}

export const importHandlers = [
  http.post('/api/imports', async ({ request }) => {
    const form = await request.formData()
    const file = form.get('file')
    if (!(file instanceof File)) {
      return HttpResponse.json({ message: 'file is required' }, { status: 400 })
    }

    const dryRun = String(form.get('dryRun') ?? 'true') === 'true'
    const jobId = startJob({ run: () => report(dryRun), thresholdMs: 1800 })

    await delay(120)
    return HttpResponse.json({ jobId }, { status: 202 })
  }),
]
