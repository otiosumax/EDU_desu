import { apiGet, apiPost } from './client'
import type { HealthResponse, SessionUser } from './types'

export const fetchMe = () => apiGet<SessionUser>('/auth/me')

export const loginRequest = (login: string, password: string) =>
  apiPost<void>('/auth/login', { login, password })

export const logoutRequest = () => apiPost<void>('/auth/logout')

export const healthRequest = () => apiGet<HealthResponse>('/health')
