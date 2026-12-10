import { useTranslation } from 'react-i18next'
import { KeyLink } from '../shared/Key'
import { PageHead } from '../shared/PageHead'

export default function Denied() {
  const { t } = useTranslation('auth')
  return (
    <PageHead
      title={t('denied.title')}
      meta={t('denied.line')}
      actions={
        <KeyLink to="/" variant="paper">
          {t('denied.action')}
        </KeyLink>
      }
    />
  )
}
