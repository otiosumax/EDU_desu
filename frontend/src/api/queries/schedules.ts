import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiBlob, apiGet, apiPatch, apiPost } from '../client'
import type { RemarkResult, ScheduleDay, ScheduleRule, ScheduleVersion } from '../types'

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

export function useScheduleVersions(programId: string) {
  return useQuery({
    queryKey: ['schedules', programId],
    queryFn: async () => {
      const data = await apiGet<{ items: ScheduleVersion[] }>(`/programs/${programId}/schedules`)
      return data.items
    },
  })
}

export function useRecognizeRemark(scheduleId: string) {
  return useMutation({
    mutationFn: (text: string) => apiPost<RemarkResult>(`/schedules/${scheduleId}/remarks`, { text }),
  })
}

export function useRegenerate(scheduleId: string) {
  return useMutation({
    mutationFn: (rule: ScheduleRule) => apiPost<{ jobId: string }>(`/schedules/${scheduleId}/regenerate`, { rule }),
  })
}

export async function exportSchedule(scheduleId: string) {
  const file = await apiBlob(`/schedules/${scheduleId}/export.xlsx`)
  const url = URL.createObjectURL(file.blob)
  const link = document.createElement('a')
  link.href = url
  link.download = file.filename ?? 'schedule.xlsx'
  document.body.append(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
