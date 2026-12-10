import { Navigate, useParams } from 'react-router'
import type { CatalogKind } from '../api/types'
import { useAuth } from '../auth/context'
import { CatalogScreen } from '../features/catalog/CatalogScreen'
import { kinds } from '../features/catalog/config'

export default function Catalog() {
  const { kind } = useParams()
  const { can } = useAuth()

  if (!kinds.includes(kind as CatalogKind)) {
    return <Navigate to="/catalogs/disciplines" replace />
  }

  return <CatalogScreen kind={kind as CatalogKind} canEdit={can('edit')} />
}
