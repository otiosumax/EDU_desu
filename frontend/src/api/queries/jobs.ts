import { useQuery } from '@tanstack/react-query'
import { apiGet } from '../client'
import type { Job } from '../types'

export function useJob<T = import('../types').JobResult>(jobId: string | null) {
  return useQuery({
    queryKey: ['job', jobId],
    queryFn: () => apiGet<Job<T>>(`/jobs/${jobId}`),
    enabled: Boolean(jobId),
    // Опрос идёт только пока задача не терминальна; в скрытой вкладке молчит.
    refetchInterval: (query) => {
      const status = query.state.data?.status
      return status === 'queued' || status === 'running' ? 1200 : false
    },
    refetchIntervalInBackground: false,
    retry: false,
  })
}
