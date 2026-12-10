import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiDelete, apiGet, apiPatch, apiPost } from '../client'
import type { CatalogItem, CatalogKind } from '../types'

export const catalogKey = (kind: CatalogKind) => ['catalog', kind] as const

export function useCatalog(kind: CatalogKind) {
  return useQuery({
    queryKey: catalogKey(kind),
    queryFn: async () => {
      const data = await apiGet<{ items: CatalogItem[] }>(`/${kind}`)
      return data.items
    },
  })
}

export function useCatalogMutations(kind: CatalogKind) {
  const queryClient = useQueryClient()
  const invalidate = () => queryClient.invalidateQueries({ queryKey: catalogKey(kind) })

  const create = useMutation({
    mutationFn: (values: Record<string, string | number>) => apiPost<CatalogItem>(`/${kind}`, values),
    onSuccess: invalidate,
  })

  const update = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Record<string, string | number | string[]> }) =>
      apiPatch<CatalogItem>(`/${kind}/${id}`, patch),
    onSuccess: invalidate,
  })

  const remove = useMutation({
    mutationFn: (id: string) => apiDelete(`/${kind}/${id}`),
    onSuccess: invalidate,
  })

  return { create, update, remove }
}
