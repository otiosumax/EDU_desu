import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../auth/context'
import { Key } from '../shared/Key'

export function Offline() {
  const { t } = useTranslation('auth')
  const { refresh } = useAuth()
  const [checking, setChecking] = useState(false)

  return (
    <div className="auth">
      <main className="auth__panel cut cut--pad">
        <p className="auth__brand">
          <span className="brand__name">{t('common:app.name')}</span>
          <span className="brand__sub">{t('common:app.subtitle')}</span>
        </p>
        <h1 className="auth__title">{t('offline.title')}</h1>
        <p className="auth__line">{t('offline.line')}</p>
        <div>
          <Key
            loading={checking}
            onClick={() => {
              setChecking(true)
              void refresh().finally(() => setChecking(false))
            }}
          >
            {t('offline.action')}
          </Key>
        </div>
      </main>
    </div>
  )
}
