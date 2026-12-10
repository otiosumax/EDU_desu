import { useTranslation } from 'react-i18next'
import { KeyLink } from '../shared/Key'
import { PageHead } from '../shared/PageHead'

export default function NotFound() {
  const { t } = useTranslation()
  return (
    <PageHead
      title={t('notFound.title')}
      meta={t('notFound.line')}
      actions={
        <KeyLink to="/" variant="paper">
          {t('notFound.action')}
        </KeyLink>
      }
    />
  )
}
