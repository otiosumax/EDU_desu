import { Navigate, Outlet, useLocation } from 'react-router'
import { Boot } from '../shared/Boot'
import { Offline } from '../routes/Offline'
import { useAuth } from './context'

export function RequireAuth() {
  const { status } = useAuth()
  const location = useLocation()

  if (status === 'pending') return <Boot />
  if (status === 'offline') return <Offline />
  if (status === 'anon') {
    const here = `${location.pathname}${location.search}`
    return <Navigate to={`/login?returnTo=${encodeURIComponent(here)}`} replace />
  }

  return <Outlet />
}
