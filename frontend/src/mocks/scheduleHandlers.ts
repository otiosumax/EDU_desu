import { delay, http, HttpResponse } from 'msw'
import type { ScheduleDay, ScheduleRule, ScheduleVersion } from '../api/types'
import { startJob } from './jobs'
import { programs } from './programs'
import { buildSchedule, infeasible, recognize, slots, tighten, withRule } from './schedule'
import { structureById, structureByProgram } from './structureHandlers'

const schedules = new Map<string, ScheduleVersion[]>()

function seed() {
  const version = structureByProgram('p-1')
  if (version) schedules.set('p-1', [buildSchedule(version)])
}
seed()

const current = (programId: string) => schedules.get(programId)?.at(-1)
const byId = (id: string) => [...schedules.values()].flat().find((schedule) => schedule.id === id)

function versionsOf(programId: string) {
  return [...(schedules.get(programId) ?? [])].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

function syncProgram(programId: string, schedule: ScheduleVersion) {
  const program = programs.find((entry) => entry.id === programId)
  if (!program) return
  program.schedule = { state: schedule.state, updatedAt: schedule.updatedAt }
  program.updatedAt = schedule.updatedAt
}

export const scheduleHandlers = [
  http.get('/api/programs/:id/schedule', async ({ params }) => {
    await delay(180)
    return HttpResponse.json({ version: current(String(params.id)) ?? null })
  }),

  http.get('/api/programs/:id/schedules', async ({ params }) => {
    await delay(180)
    return HttpResponse.json({ items: versionsOf(String(params.id)) })
  }),

  http.post('/api/structures/:id/schedules', async ({ params }) => {
    const structure = structureById(String(params.id))
    if (!structure) return HttpResponse.json({ message: 'structure not found' }, { status: 404 })
    if (structure.state !== 'approved') {
      return HttpResponse.json({ message: 'structure is not approved' }, { status: 409 })
    }
    if (current(structure.programId)) {
      return HttpResponse.json({ message: 'schedule already exists' }, { status: 409 })
    }

    const jobId = startJob({
      thresholdMs: 2600,
      run: () => {
        const scenario = localStorage.getItem('msw:scenario')
        if (scenario === 'scheduler-fail') throw new Error('solver unavailable')

        const base =
          scenario === 'schedule-infeasible' ? infeasible(structure) : buildSchedule(structure, 'optimal')
        const schedule = scenario === 'schedule-tight' ? tighten(base) : base

        schedules.set(structure.programId, [schedule])
        syncProgram(structure.programId, schedule)
        return { scheduleId: schedule.id }
      },
    })

    return HttpResponse.json({ jobId }, { status: 202 })
  }),

  http.patch('/api/schedules/:id/assignments/:aid', async ({ params, request }) => {
    const schedule = byId(String(params.id))
    if (!schedule) return HttpResponse.json({ message: 'not found' }, { status: 404 })

    const assignment = schedule.assignments.find((entry) => entry.id === params.aid)
    if (!assignment) return HttpResponse.json({ message: 'assignment not found' }, { status: 404 })

    const body = (await request.json()) as { day?: ScheduleDay; slot?: number; pinned?: boolean }
    const day = body.day ?? assignment.day
    const slot = body.slot ?? assignment.slot

    if (!slots.includes(slot)) {
      return HttpResponse.json({ message: 'slot out of range' }, { status: 400 })
    }

    const clash = schedule.assignments.find(
      (other) =>
        other.id !== assignment.id &&
        other.week === assignment.week &&
        other.day === day &&
        other.slot === slot &&
        (other.teacherId === assignment.teacherId ||
          other.roomId === assignment.roomId ||
          other.groupIds.some((group) => assignment.groupIds.includes(group))),
    )

    if (clash) return HttpResponse.json({ message: 'conflict', conflictWith: clash.id }, { status: 409 })

    assignment.day = day
    assignment.slot = slot
    if (body.pinned !== undefined) assignment.pinned = body.pinned
    schedule.updatedAt = new Date().toISOString()
    syncProgram(schedule.programId, schedule)

    await delay(160)
    return HttpResponse.json(schedule)
  }),

  http.post('/api/schedules/:id/remarks', async ({ params, request }) => {
    const schedule = byId(String(params.id))
    if (!schedule) return HttpResponse.json({ message: 'not found' }, { status: 404 })

    const body = (await request.json()) as { text?: string }
    const text = (body.text ?? '').trim()
    if (!text) return HttpResponse.json({ message: 'text is required' }, { status: 400 })

    await delay(500)
    const rule = recognize(schedule, text)
    return HttpResponse.json(rule ? { text, rule } : { text, rule: null, reason: 'teacher-not-found' })
  }),

  http.post('/api/schedules/:id/regenerate', async ({ params, request }) => {
    const schedule = byId(String(params.id))
    if (!schedule) return HttpResponse.json({ message: 'not found' }, { status: 404 })

    const body = (await request.json()) as { rule?: ScheduleRule }
    if (!body.rule) return HttpResponse.json({ message: 'rule is required' }, { status: 400 })

    const rule = body.rule
    const jobId = startJob({
      thresholdMs: 2400,
      run: () => {
        const next = withRule(schedule, rule)
        schedules.set(schedule.programId, [...(schedules.get(schedule.programId) ?? []), next])
        syncProgram(schedule.programId, next)
        return { scheduleId: next.id }
      },
    })

    return HttpResponse.json({ jobId }, { status: 202 })
  }),

  http.get('/api/schedules/:id/export.xlsx', ({ params }) => {
    const schedule = byId(String(params.id))
    if (!schedule) return HttpResponse.json({ message: 'not found' }, { status: 404 })

    const rows = [
      ['Неделя', 'День', 'Пара', 'Дисциплина', 'Тема', 'Вид', 'Поток', 'Аудитория', 'Преподаватель'],
      ...schedule.assignments.map((assignment) => [
        assignment.week === 'odd' ? 'числитель' : 'знаменатель',
        assignment.day,
        String(assignment.slot),
        assignment.disciplineName,
        assignment.topicName,
        assignment.kind,
        assignment.groupNames.join(', '),
        assignment.roomName ?? '',
        assignment.teacherName,
      ]),
    ]

    return new HttpResponse(rows.map((row) => row.join(';')).join('\n'), {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': 'attachment; filename="schedule.xlsx"',
      },
    })
  }),
]

