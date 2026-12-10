import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiPatch, apiPost } from '../client'
import type { DisciplinePatch, Program, StructureVersion } from '../types'

export const programKey = (id: string) => ['program', id] as const
export const structureKey = (id: string) => ['structure', id] as const

export function useProgram(id: string) {
  return useQuery({
    queryKey: programKey(id),
    queryFn: () => apiGet<Program>(`/programs/${id}`),
  })
}

export function useStructure(programId: string) {
  return useQuery({
    queryKey: structureKey(programId),
    queryFn: async () => {
      const data = await apiGet<{ version: StructureVersion | null }>(`/programs/${programId}/structure`)
      return data.version
    },
  })
}

export function useGenerateStructure(programId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => apiPost<{ jobId: string }>(`/programs/${programId}/structures`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: programKey(programId) }),
  })
}

function useStructureMutation<Args>(request: (args: Args) => Promise<StructureVersion>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: request,
    onSuccess: (version) => {
      queryClient.setQueryData(structureKey(version.programId), version)
      void queryClient.invalidateQueries({ queryKey: programKey(version.programId) })
    },
  })
}

export function useSaveStructure(structureId: string) {
  return useStructureMutation<DisciplinePatch[]>((disciplines) =>
    apiPatch<StructureVersion>(`/structures/${structureId}`, { disciplines }),
  )
}

export function useRedistribute(structureId: string) {
  return useStructureMutation<void>(() =>
    apiPatch<StructureVersion>(`/structures/${structureId}`, { redistribute: true }),
  )
}

export function usePropose(structureId: string, disciplineId: string) {
  return useMutation({
    mutationFn: (remark: string | null) =>
      apiPost<{ jobId: string }>(`/structures/${structureId}/disciplines/${disciplineId}/proposals`, {
        remark: remark ?? undefined,
      }),
  })
}

export function useApplyProposal(structureId: string) {
  return useStructureMutation<{ proposalId: string }>(({ proposalId }) =>
    apiPatch<StructureVersion>(`/structures/${structureId}`, { applyProposal: proposalId }),
  )
}

export function useApproveStructure(structureId: string) {
  return useStructureMutation<void>(() =>
    apiPost<StructureVersion>(`/structures/${structureId}/approve`),
  )
}
