import { describe, expect, it } from 'vitest'
import type { StructureVersion } from '../api/types'
import { buildDiscipline, type PlanDiscipline } from '../domain/structure'
import { buildSchedule, lessonsOf, withRule } from './schedule'

const plan: PlanDiscipline = {
  id: 'disc-test',
  name: 'Проверочная дисциплина',
  code: 'П-01',
  hours: { lecture: 18, seminar: 18, practice: 18, independent: 36 },
  topics: [
    { name: 'Первая', weight: 2 },
    { name: 'Вторая', weight: 2 },
    { name: 'Третья', weight: 1 },
  ],
}

const version: StructureVersion = {
  id: 'st-test',
  programId: 'p-test',
  state: 'approved',
  updatedAt: '2026-12-10T00:00:00Z',
  disciplines: [buildDiscipline(plan)],
  warnings: [],
  proposals: [],
}

describe('buildSchedule', () => {
  it('размещает все занятия: сумма сетки и лотка равна числу пар', () => {
    const schedule = buildSchedule(version)
    expect(schedule.assignments.length + schedule.unplaced.length).toBe(lessonsOf(version).length)
    expect(schedule.unplaced).toHaveLength(0)
    expect(schedule.status).toBe('optimal')
  })

  it('не ставит в одну ячейку занятия одного преподавателя, потока или аудитории', () => {
    const schedule = buildSchedule(version)
    const cells = new Map<string, typeof schedule.assignments>()

    for (const assignment of schedule.assignments) {
      const key = `${assignment.week}|${assignment.day}|${assignment.slot}`
      cells.set(key, [...(cells.get(key) ?? []), assignment])
    }

    for (const entries of cells.values()) {
      for (let i = 0; i < entries.length; i += 1) {
        for (let j = i + 1; j < entries.length; j += 1) {
          const a = entries[i]
          const b = entries[j]
          const clash =
            a.teacherId === b.teacherId ||
            a.roomId === b.roomId ||
            a.groupIds.some((group) => b.groupIds.includes(group))
          expect(clash).toBe(false)
        }
      }
    }
  })

  it('правило уводит пары преподавателя из запрещённой ячейки', () => {
    const schedule = buildSchedule(version)
    const sample = schedule.assignments[0]
    const rule = {
      kind: 'teacher_unavailable' as const,
      teacherId: sample.teacherId,
      teacherName: sample.teacherName,
      day: sample.day,
      slot: sample.slot,
    }

    const next = withRule(schedule, rule)
    const left = next.assignments.filter(
      (assignment) =>
        assignment.teacherId === rule.teacherId &&
        assignment.day === rule.day &&
        assignment.slot === rule.slot &&
        !assignment.pinned,
    )

    expect(next.id).not.toBe(schedule.id)
    expect(left).toHaveLength(0)
    expect(next.assignments).toHaveLength(schedule.assignments.length)
  })

  it('раскладывает обе недели цикла', () => {
    const schedule = buildSchedule(version)
    const weeks = new Set(schedule.assignments.map((assignment) => assignment.week))
    expect(weeks.has('odd')).toBe(true)
    expect(weeks.has('even')).toBe(true)
  })
})
