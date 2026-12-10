import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Key } from '../../shared/Key'

export function ApproveDialog({
  programTitle,
  hours,
  pending,
  onCancel,
  onConfirm,
}: {
  programTitle: string
  hours: number
  pending: boolean
  onCancel: () => void
  onConfirm: () => Promise<void>
}) {
  const { t } = useTranslation('structure')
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
      aria-labelledby="approve-title"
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
          <h2 className="modal__title" id="approve-title">
            {t('approve.title')}
          </h2>
          <p className="modal__hint">{t('approve.line', { program: programTitle, hours })}</p>
        </div>

        <div className="modal__actions">
          <Key variant="primary" loading={pending} onClick={() => void onConfirm()}>
            {t('approve.confirm')}
          </Key>
          <Key variant="quiet" onClick={onCancel} disabled={pending}>
            {t('approve.cancel')}
          </Key>
        </div>
      </div>
    </dialog>
  )
}
