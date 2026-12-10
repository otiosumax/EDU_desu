import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiPatch, apiPost } from '../client'
import type { ScheduleDay, ScheduleVersion } from '../types'

export const scheduleKey = (programId: string) => ['schedule', programId] as const

export function useSchedule(programId: string) {
  return useQuery({
    queryKey: scheduleKey(programId),
    queryFn: async () => {
      const data = await apiGet<{ version: ScheduleVersion | null }>(`/programs/${programId}/schedule`)
      return data.version
    },
  })
}

export function useBuildSchedule(structureId: string) {
  return useMutation({
    mutationFn: () => apiPost<{ jobId: string }>(`/structures/${structureId}/schedules`),
  })
}

export function useMoveAssignment(scheduleId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ assignmentId, day, slot, pinned }: { assignmentId: string; day: ScheduleDay; slot: number; pinned?: boolean }) =>
      apiPatch<ScheduleVersion>(`/schedules/${scheduleId}/assignments/${assignmentId}`, { day, slot, pinned }),
    onSuccess: (schedule) => {
      queryClient.setQueryData(scheduleKey(schedule.programId), schedule)
    },
  })
}
