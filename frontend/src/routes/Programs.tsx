import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../auth/context'
import { CreateProgramDialog } from '../features/programs/CreateProgramDialog'
import { ProgramsScreen } from '../features/programs/ProgramsScreen'
import { Key } from '../shared/Key'
import { PageHead } from '../shared/PageHead'

export default function Programs() {
  const { t } = useTranslation('programs')
  const { can } = useAuth()
  const canCreate = can('edit')
  const [creating, setCreating] = useState(false)

  return (
    <>
      <PageHead
        title={t('title')}
        meta={canCreate ? t('meta') : t('readOnly')}
        actions={
          canCreate ? (
            <Key variant="primary" onClick={() => setCreating(true)}>
              {t('create')}
            </Key>
          ) : undefined
        }
      />
      <ProgramsScreen canCreate={canCreate} onCreate={() => setCreating(true)} />
      {creating ? <CreateProgramDialog onClose={() => setCreating(false)} /> : null}
    </>
  )
}
