import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Key } from '../shared/Key'
import { useAuth } from './context'

const WARN_BEFORE_MS = 2 * 60 * 1000
const TICK_MS = 15_000

export function SessionExpiryBar() {
  const { user, refresh } = useAuth()
  const { t } = useTranslation('auth')
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), TICK_MS)
    return () => window.clearInterval(id)
  }, [])

  const remaining = user?.expiresAt ? new Date(user.expiresAt).getTime() - now : Number.POSITIVE_INFINITY
  const near = remaining > 0 && remaining <= WARN_BEFORE_MS

  useEffect(() => {
    if (!near) return
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refresh()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [near, refresh])

  if (!user?.expiresAt || remaining <= 0 || remaining > WARN_BEFORE_MS) return null

  const minutes = Math.max(1, Math.round(remaining / 60_000))

  return (
    <div className="expiry" role="status">
      <div className="container expiry__inner">
        <span>{t('expiry.text', { count: minutes })}</span>
        <Key size="sm" onClick={() => void refresh()}>
          {t('expiry.action')}
        </Key>
      </div>
    </div>
  )
}
