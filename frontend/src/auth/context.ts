import { createContext, useContext } from 'react'
import type { SessionUser } from '../api/types'
import type { Action } from './roles'

export type AuthStatus = 'pending' | 'authed' | 'anon' | 'offline'

export interface AuthState {
  status: AuthStatus
  user: SessionUser | null
  notice: 'expired' | null
}

export interface AuthContextValue extends AuthState {
  login: (login: string, password: string) => Promise<void>
  logout: () => Promise<void>
  refresh: () => Promise<void>
  can: (action: Action) => boolean
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside AuthProvider')
  return value
}
