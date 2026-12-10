import { delay, http, HttpResponse } from 'msw'
import type { Program, SessionUser } from '../api/types'
import { programs } from './programs'
import { catalogHandlers } from './catalogHandlers'
import { structureHandlers } from './structureHandlers'
import { jobHandlers } from './jobHandlers'
import { scheduleHandlers } from './scheduleHandlers'
import { importHandlers } from './importHandlers'

// Демо-учётка макета. Настоящий администратор создаётся командой server create-admin.
const DEMO_LOGIN = 'admin'
const DEMO_PASSWORD = 'cobalt-demo-2026'
const IDLE_MS = 30 * 60 * 1000
const BLOCK_MS = 15 * 60 * 1000
const MAX_FAILURES = 5

type Scenario =
  | 'authed'
  | 'expired'
  | 'forbidden'
  | 'offline'
  | 'session-expiring'
  | 'api-error'
  | 'slow'
  | 'empty'

// Сценарий переключается из консоли: localStorage.setItem('msw:scenario', 'offline')
const scenario = (): Scenario => (localStorage.getItem('msw:scenario') as Scenario | null) ?? 'authed'

const SESSION_KEY = 'msw:session'

function readSession(): SessionUser | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as SessionUser
    return new Date(parsed.expiresAt).getTime() > Date.now() ? parsed : null
  } catch {
    return null
  }
}

function writeSession(value: SessionUser | null) {
  if (value) sessionStorage.setItem(SESSION_KEY, JSON.stringify(value))
  else sessionStorage.removeItem(SESSION_KEY)
}

let session: SessionUser | null = readSession()
let failures = 0
let blockedUntil = 0

function currentUser(): SessionUser {
  const lifetime = scenario() === 'session-expiring' ? 90_000 : IDLE_MS
  return {
    id: 'u-1',
    login: DEMO_LOGIN,
    role: 'admin',
    expiresAt: new Date(Date.now() + lifetime).toISOString(),
  }
}

const unauthorized = () => HttpResponse.json({ message: 'unauthorized' }, { status: 401 })

export const handlers = [
  http.get('/api/health', () =>
    scenario() === 'offline' ? HttpResponse.error() : HttpResponse.json({ status: 'ok' }),
  ),

  http.post('/api/auth/login', async ({ request }) => {
    if (scenario() === 'offline') return HttpResponse.error()
    await delay(350)

    if (Date.now() < blockedUntil) {
      return new HttpResponse(null, {
        status: 429,
        headers: { 'Retry-After': String(Math.ceil((blockedUntil - Date.now()) / 1000)) },
      })
    }

    const body = (await request.json()) as { login?: string; password?: string }
    if (body.login !== DEMO_LOGIN || body.password !== DEMO_PASSWORD) {
      failures += 1
      if (failures >= MAX_FAILURES) {
        failures = 0
        blockedUntil = Date.now() + BLOCK_MS
      }
      return HttpResponse.json({ message: 'invalid credentials' }, { status: 401 })
    }

    failures = 0
    session = currentUser()
    writeSession(session)
    return HttpResponse.json({ ok: true })
  }),

  http.get('/api/auth/me', async () => {
    if (scenario() === 'offline') return HttpResponse.error()
    await delay(120)
    session = session ?? readSession()
    if (scenario() === 'expired' || !session) return unauthorized()
    // Каждый запрос продлевает сессию — так же, как сервер по варианту A.
    session = currentUser()
    writeSession(session)
    return HttpResponse.json(session)
  }),

  http.post('/api/auth/logout', () => {
    session = null
    writeSession(null)
    return new HttpResponse(null, { status: 204 })
  }),

  http.get('/api/programs', async ({ request }) => {
    if (scenario() === 'offline') return HttpResponse.error()
    if (scenario() === 'api-error') {
      await delay(200)
      return HttpResponse.json({ message: 'internal error' }, { status: 500 })
    }
    const url = new URL(request.url)
    const search = (url.searchParams.get('search') ?? '').trim().toLowerCase()
    const state = url.searchParams.get('state') ?? 'all'
    const page = Math.max(1, Number(url.searchParams.get('page') ?? '1') || 1)
    const limit = Math.max(1, Number(url.searchParams.get('limit') ?? '20') || 20)

    let items = programs.filter((program) => {
      const matchesSearch =
        !search ||
        program.title.toLowerCase().includes(search) ||
        program.direction.toLowerCase().includes(search)
      const matchesState = state === 'all' || program.structure?.state === state
      return matchesSearch && matchesState
    })

    items = [...items].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    const total = items.length
    const start = (page - 1) * limit

    await delay(scenario() === 'slow' ? 2500 : 320)
    if (scenario() === 'empty') return HttpResponse.json({ items: [], total: 0, page, limit })
    return HttpResponse.json({ items: items.slice(start, start + limit), total, page, limit })
  }),

  http.post('/api/programs', async ({ request }) => {
    if (scenario() === 'offline') return HttpResponse.error()
    const body = (await request.json()) as { title?: string; direction?: string; year?: number }
    const title = (body.title ?? '').trim()
    const direction = (body.direction ?? '').trim()
    const year = Number(body.year)

    if (!title || !direction) {
      return HttpResponse.json({ message: 'title and direction are required' }, { status: 400 })
    }
    if (!Number.isInteger(year) || year < 2000 || year > 2100) {
      return HttpResponse.json({ message: 'year is out of range' }, { status: 400 })
    }

    await delay(260)
    const now = new Date().toISOString()
    const program: Program = {
      id: `p-${programs.length + 1}`,
      title,
      direction,
      year,
      structure: null,
      schedule: null,
      updatedAt: now,
    }
    programs.unshift(program)
    return HttpResponse.json(program, { status: 201 })
  }),

  ...catalogHandlers,
  ...importHandlers,
  ...structureHandlers,
  ...scheduleHandlers,
  ...jobHandlers,

  http.all('/api/*', ({ request }) => {
    if (scenario() === 'forbidden') return HttpResponse.json({ message: 'forbidden' }, { status: 403 })
    if (scenario() === 'api-error') {
      return HttpResponse.json({ message: 'internal error' }, { status: 500 })
    }
    return HttpResponse.json(
      { message: `no mock for ${new URL(request.url).pathname}` },
      { status: 404 },
    )
  }),
]
