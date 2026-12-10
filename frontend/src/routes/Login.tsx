import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useSearchParams } from 'react-router'
import { ApiError } from '../api/client'
import { useAuth } from '../auth/context'
import { safeReturnTo } from '../auth/returnTo'
import { TextField } from '../shared/Field'
import { Key } from '../shared/Key'

type ErrorKind = 'empty' | 'invalid' | 'rate' | 'offline' | null

const COMMAND = 'server reset-password'

export default function Login() {
  const { t } = useTranslation('auth')
  const { status, notice, login } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const target = safeReturnTo(params.get('returnTo'))
  const passwordRef = useRef<HTMLInputElement>(null)

  const [loginValue, setLoginValue] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<ErrorKind>(null)
  const [wait, setWait] = useState(0)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (status === 'authed') navigate(target, { replace: true })
  }, [status, target, navigate])

  useEffect(() => {
    if (wait <= 0) return
    const id = window.setInterval(() => setWait((value) => Math.max(0, value - 1)), 1000)
    return () => window.clearInterval(id)
  }, [wait])

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting || wait > 0) return
    if (!loginValue.trim() || !password) {
      setError('empty')
      return
    }

    setSubmitting(true)
    setError(null)
    try {
      await login(loginValue.trim(), password)
    } catch (error_: unknown) {
      if (error_ instanceof ApiError) {
        if (error_.status === 401) {
          setError('invalid')
          setPassword('')
          passwordRef.current?.focus()
        } else if (error_.status === 429) {
          setError('rate')
          setWait(error_.retryAfter && error_.retryAfter > 0 ? error_.retryAfter : 900)
        } else {
          setError('offline')
        }
      } else {
        setError('offline')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const message =
    error === 'empty'
      ? t('error.empty')
      : error === 'invalid'
        ? t('error.invalid')
        : error === 'rate'
          ? t('error.rate', { minutes: Math.max(1, Math.ceil(wait / 60)) })
          : error === 'offline'
            ? t('error.offline')
            : ''

  return (
    <div className="auth">
      <main className="auth__panel cut cut--pad">
        <p className="auth__brand">
          <span className="brand__name">{t('common:app.name')}</span>
          <span className="brand__sub">{t('common:app.subtitle')}</span>
        </p>

        <div className="auth__head">
          <h1 className="auth__title">{t('title')}</h1>
          <p className="auth__line">{t('line')}</p>
        </div>

        {notice === 'expired' && !error ? (
          <p className="auth__notice" role="status">
            {t('expired')}
          </p>
        ) : null}

        <form className="auth__form" onSubmit={onSubmit} noValidate>
          <TextField
            id="login"
            label={t('login')}
            autoComplete="username"
            autoFocus
            spellCheck={false}
            autoCapitalize="none"
            value={loginValue}
            disabled={submitting}
            onChange={(event) => setLoginValue(event.target.value)}
          />
          <TextField
            id="password"
            type="password"
            label={t('password')}
            autoComplete="current-password"
            value={password}
            disabled={submitting}
            inputRef={passwordRef}
            onChange={(event) => setPassword(event.target.value)}
          />

          {message ? (
            <p className="auth__error" role="alert">
              {message}
            </p>
          ) : null}

          <div>
            <Key type="submit" variant="primary" loading={submitting} disabled={wait > 0}>
              {t('submit')}
            </Key>
          </div>
        </form>

        <div className="auth__reset">
          <p className="auth__note">{t('resetNote')}</p>
          <div className="cmd-row">
            <code className="cmd">{COMMAND}</code>
            <Key
              size="sm"
              variant="quiet"
              onClick={() => {
                void navigator.clipboard
                  ?.writeText(COMMAND)
                  .then(() => {
                    setCopied(true)
                    window.setTimeout(() => setCopied(false), 2000)
                  })
                  .catch(() => undefined)
              }}
            >
              {copied ? t('copied') : t('copy')}
            </Key>
          </div>
        </div>
        <p className="auth__build mono">{import.meta.env.MODE}</p>
      </main>
    </div>
  )
}
