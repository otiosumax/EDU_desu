import i18n from '../i18n'
import { Key } from './Key'

export function MockFailure({ error }: { error: unknown }) {
  const detail = error instanceof Error ? error.message : String(error)

  return (
    <div className="auth">
      <main className="auth__panel cut cut--pad">
        <p className="auth__brand">
          <span className="brand__name">{i18n.t('app.name')}</span>
          <span className="brand__sub">{i18n.t('app.subtitle')}</span>
        </p>
        <h1 className="auth__title">{i18n.t('mockFail.title')}</h1>
        <p className="auth__line">{i18n.t('mockFail.line')}</p>
        <p className="auth__note">{i18n.t('mockFail.hint')}</p>
        <p className="auth__note mono">{detail}</p>
        <div>
          <Key onClick={() => window.location.reload()}>{i18n.t('mockFail.action')}</Key>
        </div>
      </main>
    </div>
  )
}
