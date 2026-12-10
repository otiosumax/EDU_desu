import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink } from 'react-router'
import { useAuth } from '../../auth/context'
import { Key } from '../../shared/Key'
import { destinations } from '../nav'
import { CommandPalette } from './CommandPalette'

export function TopBar() {
  const { t } = useTranslation()
  const { user, logout } = useAuth()
  const [paletteOpen, setPaletteOpen] = useState(false)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPaletteOpen((value) => !value)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <header className="topbar">
      <div className="container">
        <div className="topbar__inner">
          <Link to="/" className="brand" aria-label={`${t('app.name')} — ${t('app.subtitle')}`}>
            <span className="brand__name">{t('app.name')}</span>
            <span className="brand__sub">{t('app.subtitle')}</span>
          </Link>

          <nav className="nav" aria-label={t('nav.aria')}>
            {destinations.map((item) => (
              <NavLink key={item.id} to={item.to} end={item.end} className="nav__link">
                {t(item.labelKey)}
              </NavLink>
            ))}
          </nav>

          <div className="topbar__spacer" />

          <div className="topbar__tools">
            <button
              type="button"
              className="key key--quiet key--sm palette-trigger"
              aria-haspopup="dialog"
              aria-keyshortcuts="Meta+K Control+K"
              onClick={() => setPaletteOpen(true)}
            >
              <span className="palette-trigger__label">{t('palette.trigger')}</span>
              <span className="palette-trigger__short">{t('palette.short')}</span>
              <kbd className="kbd">⌘K</kbd>
            </button>

            <details className="account">
              <summary className="key key--quiet key--sm" aria-label={t('account.label')}>
                {user?.login}
              </summary>
              <div className="account__panel cut cut--pad">
                <div className="account__who">
                  <span className="account__login">{user?.login}</span>
                  <span className="account__role">
                    {user ? t(`account.role.${user.role}`) : null}
                  </span>
                </div>
                <Key variant="quiet" size="sm" onClick={() => void logout()}>
                  {t('account.logout')}
                </Key>
              </div>
            </details>
          </div>
        </div>
      </div>

      {paletteOpen ? <CommandPalette onClose={() => setPaletteOpen(false)} /> : null}
    </header>
  )
}
