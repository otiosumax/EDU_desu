import { useTranslation } from 'react-i18next'

export function Boot() {
  const { t } = useTranslation()
  return (
    <div className="boot" role="status" aria-live="polite">
      <span>{t('boot.line')}</span>
      <span className="boot__bar" aria-hidden="true" />
    </div>
  )
}
