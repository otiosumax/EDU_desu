import { delay, http, HttpResponse } from 'msw'
import type { ScheduleDay, ScheduleVersion } from '../api/types'
import { startJob } from './jobs'
import { programs } from './programs'
import { buildSchedule, infeasible, slots, tighten } from './schedule'
import { structureById, structureByProgram } from './structureHandlers'

const schedules = new Map<string, ScheduleVersion>()

function seed() {
  const version = structureByProgram('p-1')
  if (version) schedules.set('p-1', buildSchedule(version))
}
seed()

function byId(id: string): ScheduleVersion | undefined {
  for (const schedule of schedules.values()) {
    if (schedule.id === id) return schedule
  }
  return undefined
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
    return HttpResponse.json({ version: schedules.get(String(params.id)) ?? null })
  }),

  http.post('/api/structures/:id/schedules', async ({ params }) => {
    const structure = structureById(String(params.id))
    if (!structure) return HttpResponse.json({ message: 'structure not found' }, { status: 404 })
    if (structure.state !== 'approved') {
      return HttpResponse.json({ message: 'structure is not approved' }, { status: 409 })
    }
    if (schedules.has(structure.programId)) {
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

        schedules.set(structure.programId, schedule)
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

    if (clash) {
      return HttpResponse.json({ message: 'conflict', conflictWith: clash.id }, { status: 409 })
    }

    assignment.day = day
    assignment.slot = slot
    if (body.pinned !== undefined) assignment.pinned = body.pinned
    schedule.updatedAt = new Date().toISOString()
    syncProgram(schedule.programId, schedule)

    await delay(160)
    return HttpResponse.json(schedule)
  }),
]
