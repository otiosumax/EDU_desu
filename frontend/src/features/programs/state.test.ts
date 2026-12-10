import { describe, expect, it } from 'vitest'
import type { Program } from '../../api/types'
import { isScheduleStale } from './state'

const program = (structure: string | null, schedule: string | null): Program => ({
  id: 'p-1',
  title: 'Программа',
  direction: '09.03.03',
  year: 2026,
  structure: structure ? { state: 'approved', updatedAt: structure } : null,
  schedule: schedule ? { state: 'approved', updatedAt: schedule } : null,
  updatedAt: '2026-12-01T00:00:00Z',
})

describe('isScheduleStale', () => {
  it('расписание старше структуры — устарело', () => {
    expect(isScheduleStale(program('2026-12-05T00:00:00Z', '2026-12-04T00:00:00Z'))).toBe(true)
  })

  it('собрано после структуры — не устарело', () => {
    expect(isScheduleStale(program('2026-12-05T00:00:00Z', '2026-12-06T00:00:00Z'))).toBe(false)
  })

  it('без структуры или расписания признака нет', () => {
    expect(isScheduleStale(program(null, null))).toBe(false)
    expect(isScheduleStale(program('2026-12-05T00:00:00Z', null))).toBe(false)
  })
})
