import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ApiError, SESSION_EXPIRED_EVENT } from '../api/client'
import { fetchMe, loginRequest, logoutRequest } from '../api/session'
import { AuthContext, type AuthContextValue, type AuthState } from './context'
import { can, type Action } from './roles'

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [state, setState] = useState<AuthState>({ status: 'pending', user: null, notice: null })

  useEffect(() => {
    let cancelled = false
    fetchMe()
      .then((user) => {
        if (!cancelled) setState({ status: 'authed', user, notice: null })
      })
      .catch((error: unknown) => {
        if (cancelled) return
        const anon = error instanceof ApiError && error.status === 401
        setState({ status: anon ? 'anon' : 'offline', user: null, notice: null })
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const onExpired = () => {
      queryClient.clear()
      setState({ status: 'anon', user: null, notice: 'expired' })
    }
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired)
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired)
  }, [queryClient])

  const login = useCallback(
    async (loginValue: string, password: string) => {
      await loginRequest(loginValue, password)
      const user = await fetchMe()
      queryClient.clear()
      setState({ status: 'authed', user, notice: null })
    },
    [queryClient],
  )

  const logout = useCallback(async () => {
    try {
      await logoutRequest()
    } catch {
      // Сессия могла уже истечь — локальное состояние всё равно сбрасываем.
    }
    queryClient.clear()
    setState({ status: 'anon', user: null, notice: null })
  }, [queryClient])

  const refresh = useCallback(async () => {
    try {
      const user = await fetchMe()
      setState({ status: 'authed', user, notice: null })
    } catch (error: unknown) {
      if (error instanceof ApiError && error.status === 401) {
        queryClient.clear()
        setState({ status: 'anon', user: null, notice: 'expired' })
        return
      }
      setState((current) => (current.status === 'authed' ? current : { status: 'offline', user: null, notice: null }))
    }
  }, [queryClient])

  const value = useMemo<AuthContextValue>(
    () => ({
      ...state,
      login,
      logout,
      refresh,
      can: (action: Action) => can(state.user?.role, action),
    }),
    [state, login, logout, refresh],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

