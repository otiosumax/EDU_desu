import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Key } from '../../shared/Key'

export function DeleteCatalogDialog({
  name,
  pending,
  onCancel,
  onConfirm,
}: {
  name: string
  pending: boolean
  onCancel: () => void
  onConfirm: () => Promise<void>
}) {
  const { t } = useTranslation('catalog')
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    dialog?.showModal()
    return () => {
      if (dialog?.open) dialog.close()
    }
  }, [])

  return (
    <dialog
      ref={dialogRef}
      className="modal"
      aria-labelledby="delete-title"
      onCancel={(event) => {
        event.preventDefault()
        if (!pending) onCancel()
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current && !pending) onCancel()
      }}
    >
      <div className="modal__inner">
        <div>
          <h2 className="modal__title" id="delete-title">
            {t('delete.title')}
          </h2>
          <p className="modal__hint">{t('delete.line', { name })}</p>
        </div>

        <div className="modal__actions">
          <Key className="key--danger" loading={pending} onClick={() => void onConfirm()}>
            {t('delete.confirm')}
          </Key>
          <Key variant="quiet" onClick={onCancel} disabled={pending}>
            {t('delete.cancel')}
          </Key>
        </div>
      </div>
    </dialog>
  )
}
