export class ApiError extends Error {
  readonly status: number
  readonly retryAfter: number | null
  readonly detail: unknown

  constructor(status: number, message: string, detail?: unknown, retryAfter: number | null = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.detail = detail
    this.retryAfter = retryAfter
  }

  /** Сеть не ответила: сервис не запущен или пропало соединение. */
  get isNetwork() {
    return this.status === 0
  }
}

export const SESSION_EXPIRED_EVENT = 'app:session-expired'
export const FORBIDDEN_EVENT = 'app:forbidden'

const isAuthPath = (path: string) => path.startsWith('/auth/')

function parseRetryAfter(header: string | null): number | null {
  if (!header) return null
  const seconds = Number(header)
  if (Number.isFinite(seconds)) return Math.max(0, Math.round(seconds))
  const date = Date.parse(header)
  if (Number.isNaN(date)) return null
  return Math.max(0, Math.round((date - Date.now()) / 1000))
}

async function failure(response: Response): Promise<ApiError> {
  let detail: unknown
  try {
    detail = await response.json()
  } catch {
    detail = undefined
  }
  const message =
    typeof detail === 'object' && detail !== null && 'message' in detail && typeof detail.message === 'string'
      ? detail.message
      : response.statusText || `HTTP ${response.status}`
  return new ApiError(response.status, message, detail, parseRetryAfter(response.headers.get('Retry-After')))
}

export async function request(path: string, init: RequestInit = {}): Promise<Response> {
  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      ...init,
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        ...(typeof init.body === 'string' ? { 'Content-Type': 'application/json' } : {}),
        ...init.headers,
      },
    })
  } catch {
    throw new ApiError(0, 'network')
  }

  if (!response.ok) {
    const error = await failure(response)
    // 401 на /auth/* — это ответ на сам вопрос «кто я», а не потеря сессии в работе.
    if (response.status === 401 && !isAuthPath(path)) {
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT))
    }
    if (response.status === 403) {
      window.dispatchEvent(new Event(FORBIDDEN_EVENT))
    }
    throw error
  }

  return response
}

const isEmpty = (response: Response) =>
  response.status === 204 || response.headers.get('content-length') === '0'

export async function apiGet<T>(path: string): Promise<T> {
  const response = await request(path)
  return (await response.json()) as T
}

export async function apiPost<T>(path: string, body?: unknown): Promise<T> {
  const response = await request(path, {
    method: 'POST',
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  return (isEmpty(response) ? undefined : await response.json()) as T
}

export async function apiPatch<T>(path: string, body: unknown): Promise<T> {
  const response = await request(path, { method: 'PATCH', body: JSON.stringify(body) })
  return (isEmpty(response) ? undefined : await response.json()) as T
}

export async function apiDelete(path: string): Promise<void> {
  const response = await request(path, { method: 'DELETE' })
  if (!isEmpty(response)) await response.body?.cancel()
}

export async function apiUpload<T>(path: string, file: File, fields: Record<string, string> = {}): Promise<T> {
  const form = new FormData()
  for (const [key, value] of Object.entries(fields)) form.append(key, value)
  form.append('file', file)
  const response = await request(path, { method: 'POST', body: form })
  return (await response.json()) as T
}

export interface DownloadedFile {
  blob: Blob
  filename: string | null
}

export async function apiBlob(path: string): Promise<DownloadedFile> {
  const response = await request(path)
  const header = response.headers.get('Content-Disposition')
  const match = header ? /filename\*?=(?:UTF-8'')?"?([^"';]+)"?/i.exec(header) : null
  return { blob: await response.blob(), filename: match ? decodeURIComponent(match[1]) : null }
}
