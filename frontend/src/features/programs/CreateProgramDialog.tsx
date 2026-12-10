import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useCreateProgram } from '../../api/queries/programs'
import { TextField } from '../../shared/Field'
import { Key } from '../../shared/Key'

type DialogError = 'required' | 'year' | 'failed' | null

export function CreateProgramDialog({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation('programs')
  const create = useCreateProgram()
  const dialogRef = useRef<HTMLDialogElement>(null)

  const [title, setTitle] = useState('')
  const [direction, setDirection] = useState('')
  const [year, setYear] = useState(() => String(new Date().getFullYear() + 1))
  const [error, setError] = useState<DialogError>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    dialog?.showModal()
    return () => {
      if (dialog?.open) dialog.close()
    }
  }, [])

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const yearValue = Number(year)

    if (!title.trim() || !direction.trim()) {
      setError('required')
      return
    }
    if (!Number.isInteger(yearValue) || yearValue < 2000 || yearValue > 2100) {
      setError('year')
      return
    }

    setError(null)
    try {
      await create.mutateAsync({ title: title.trim(), direction: direction.trim(), year: yearValue })
      onClose()
    } catch {
      setError('failed')
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="modal"
      aria-labelledby="create-program-title"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose()
      }}
    >
      <form className="modal__inner" onSubmit={submit} noValidate>
        <div>
          <h2 className="modal__title" id="create-program-title">
            {t('createDialog.title')}
          </h2>
          <p className="modal__hint">{t('createDialog.hint')}</p>
        </div>

        <TextField
          id="program-title"
          label={t('createDialog.nameField')}
          placeholder={t('createDialog.namePlaceholder')}
          value={title}
          autoFocus
          disabled={create.isPending}
          onChange={(event) => setTitle(event.target.value)}
        />
        <TextField
          id="program-direction"
          label={t('createDialog.directionField')}
          placeholder={t('createDialog.directionPlaceholder')}
          value={direction}
          disabled={create.isPending}
          onChange={(event) => setDirection(event.target.value)}
        />
        <TextField
          id="program-year"
          label={t('createDialog.yearField')}
          type="number"
          inputMode="numeric"
          min={2000}
          max={2100}
          value={year}
          disabled={create.isPending}
          error={error === 'year' ? t('createDialog.errors.year') : undefined}
          onChange={(event) => setYear(event.target.value)}
        />

        <p className="modal__error" role="alert">
          {error === 'required' ? t('createDialog.errors.required') : null}
          {error === 'failed' ? t('createDialog.errors.failed') : null}
        </p>

        <div className="modal__actions">
          <Key type="submit" variant="primary" loading={create.isPending}>
            {t('createDialog.submit')}
          </Key>
          <Key variant="quiet" onClick={onClose} disabled={create.isPending}>
            {t('createDialog.cancel')}
          </Key>
        </div>
      </form>
    </dialog>
  )
}
