import type { Program } from '../../api/types'

/** Изменение структуры помечает связанное расписание устаревшим (ARCHITECTURE §6). */
export function isScheduleStale(program: Program): boolean {
  if (!program.structure || !program.schedule) return false
  return new Date(program.schedule.updatedAt).getTime() < new Date(program.structure.updatedAt).getTime()
}
