import { apiUpload } from './client'
import type { CatalogKind } from './types'

export function uploadImport(kind: CatalogKind, file: File, dryRun: boolean) {
  return apiUpload<{ jobId: string }>('/imports', file, {
    kind,
    dryRun: dryRun ? 'true' : 'false',
  })
}
