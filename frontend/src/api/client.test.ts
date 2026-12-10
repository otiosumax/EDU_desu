import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, FORBIDDEN_EVENT, SESSION_EXPIRED_EVENT, request } from './client'

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  })

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('request', () => {
  it('отдаёт ApiError со статусом и сообщением сервера', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => json({ message: 'плохой запрос' }, 400)),
    )
    await expect(request('/programs')).rejects.toMatchObject({ status: 400, message: 'плохой запрос' })
  })

  it('401 вне /auth объявляет потерю сессии', async () => {
    const listener = vi.fn()
    window.addEventListener(SESSION_EXPIRED_EVENT, listener)
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => json({}, 401)),
    )
    await expect(request('/programs')).rejects.toBeInstanceOf(ApiError)
    expect(listener).toHaveBeenCalledTimes(1)
    window.removeEventListener(SESSION_EXPIRED_EVENT, listener)
  })

  it('401 на /auth/me — ответ на вопрос «кто я», а не потеря сессии', async () => {
    const listener = vi.fn()
    window.addEventListener(SESSION_EXPIRED_EVENT, listener)
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => json({}, 401)),
    )
    await expect(request('/auth/me')).rejects.toBeInstanceOf(ApiError)
    expect(listener).not.toHaveBeenCalled()
    window.removeEventListener(SESSION_EXPIRED_EVENT, listener)
  })

  it('403 объявляет отсутствие прав и не объявляет потерю сессии', async () => {
    const forbidden = vi.fn()
    const expired = vi.fn()
    window.addEventListener(FORBIDDEN_EVENT, forbidden)
    window.addEventListener(SESSION_EXPIRED_EVENT, expired)
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => json({}, 403)),
    )
    await expect(request('/structures/1/approve')).rejects.toMatchObject({ status: 403 })
    expect(forbidden).toHaveBeenCalledTimes(1)
    expect(expired).not.toHaveBeenCalled()
    window.removeEventListener(FORBIDDEN_EVENT, forbidden)
    window.removeEventListener(SESSION_EXPIRED_EVENT, expired)
  })

  it('Retry-After в секундах попадает в retryAfter', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => json({}, 429, { 'Retry-After': '900' })),
    )
    await expect(request('/auth/login')).rejects.toMatchObject({ status: 429, retryAfter: 900 })
  })

  it('сетевая ошибка — статус 0', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('failed to fetch')
      }),
    )
    await expect(request('/auth/me')).rejects.toMatchObject({ status: 0 })
  })

  it('шлёт cookie и не ставит Content-Type без тела', async () => {
    const fetchMock = vi.fn(async () => json({ ok: true }))
    vi.stubGlobal('fetch', fetchMock)
    await request('/auth/me')
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(init.credentials).toBe('include')
    expect(init.headers).not.toHaveProperty('Content-Type')
  })
})
