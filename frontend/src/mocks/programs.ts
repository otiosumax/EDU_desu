import type { Program } from '../api/types'

// Синтетический набор: реальных учебных планов пока нет (ARCHITECTURE §0, §14).
// Даты намеренно разные, чтобы в реестре были черновик, утверждённое и устаревшее расписание.
export const demoPrograms: Program[] = [
  {
    id: 'p-1',
    title: 'Прикладная информатика',
    direction: '09.03.03',
    year: 2026,
    structure: { state: 'approved', updatedAt: '2026-12-08T10:20:00Z' },
    schedule: { state: 'approved', updatedAt: '2026-12-09T14:05:00Z' },
    updatedAt: '2026-12-09T14:05:00Z',
  },
  {
    id: 'p-2',
    title: 'Программная инженерия',
    direction: '09.03.04',
    year: 2026,
    structure: { state: 'approved', updatedAt: '2026-12-07T09:00:00Z' },
    schedule: { state: 'approved', updatedAt: '2026-11-30T16:40:00Z' },
    updatedAt: '2026-12-07T09:00:00Z',
  },
  {
    id: 'p-3',
    title: 'Информационная безопасность',
    direction: '10.03.01',
    year: 2025,
    structure: { state: 'draft', updatedAt: '2026-12-09T18:12:00Z' },
    schedule: null,
    updatedAt: '2026-12-09T18:12:00Z',
  },
  {
    id: 'p-4',
    title: 'Математическое обеспечение и администрирование',
    direction: '01.03.02',
    year: 2026,
    structure: null,
    schedule: null,
    updatedAt: '2026-12-02T11:30:00Z',
  },
  {
    id: 'p-5',
    title: 'Искусственный интеллект',
    direction: '09.03.05',
    year: 2026,
    structure: { state: 'archived', updatedAt: '2026-10-21T12:00:00Z' },
    schedule: { state: 'archived', updatedAt: '2026-10-22T12:00:00Z' },
    updatedAt: '2026-10-22T12:00:00Z',
  },
  {
    id: 'p-6',
    title: 'Бизнес-информатика',
    direction: '38.03.05',
    year: 2025,
    structure: { state: 'approved', updatedAt: '2026-12-01T08:15:00Z' },
    schedule: { state: 'approved', updatedAt: '2026-12-01T10:00:00Z' },
    updatedAt: '2026-12-01T10:00:00Z',
  },
  {
    id: 'p-7',
    title: 'Мехатроника и робототехника',
    direction: '15.03.06',
    year: 2024,
    structure: null,
    schedule: null,
    updatedAt: '2026-09-14T07:45:00Z',
  },
]

// Живой реестр мока: сюда пишут создание программы и генерация структуры.
export const programs: Program[] = [...demoPrograms]
