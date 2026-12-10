import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiPost } from '../client'
import type { Program, ProgramInput, ProgramList } from '../types'

export interface ProgramFilters {
  search: string
  state: string
  page: number
}

export const PROGRAMS_KEY = ['programs'] as const

export function usePrograms({ search, state, page }: ProgramFilters) {
  return useQuery({
    queryKey: [...PROGRAMS_KEY, { search, state, page }],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), limit: '20' })
      if (search) params.set('search', search)
      if (state && state !== 'all') params.set('state', state)
      return apiGet<ProgramList>(`/programs?${params.toString()}`)
    },
    placeholderData: keepPreviousData,
  })
}

export function useCreateProgram() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ProgramInput) => apiPost<Program>('/programs', input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: PROGRAMS_KEY }),
  })
}
