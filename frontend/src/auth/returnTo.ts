const FALLBACK = '/'
const ORIGIN = 'http://app.local'

/**
 * После входа возвращаем только на внутренний путь: `//evil.com`, `https://…`
 * и обратные слэши — открытый редирект на чужой сайт.
 */
export function safeReturnTo(raw: string | null | undefined): string {
  if (!raw) return FALLBACK
  if (raw.includes('\\')) return FALLBACK
  if (!raw.startsWith('/') || raw.startsWith('//')) return FALLBACK
  try {
    const url = new URL(raw, ORIGIN)
    if (url.origin !== ORIGIN) return FALLBACK
    return `${url.pathname}${url.search}${url.hash}`
  } catch {
    return FALLBACK
  }
}
