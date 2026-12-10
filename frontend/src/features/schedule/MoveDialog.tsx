import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Assignment, ScheduleDay } from '../../api/types'
import { Key } from '../../shared/Key'

const days: ScheduleDay[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat']
const slots = [1, 2, 3, 4, 5, 6, 7]

export function MoveDialog({
  assignment,
  conflictAt,
  pending,
  onCancel,
  onConfirm,
}: {
  assignment: Assignment
  conflictAt: (day: ScheduleDay, slot: number) => Assignment | null
  pending: boolean
  onCancel: () => void
  onConfirm: (day: ScheduleDay, slot: number, pinned: boolean) => Promise<void>
}) {
  const { t } = useTranslation('schedule')
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [day, setDay] = useState<ScheduleDay>(assignment.day)
  const [slot, setSlot] = useState(assignment.slot)
  const [pinned, setPinned] = useState(assignment.pinned)
  const [failed, setFailed] = useState(false)

  const conflict = conflictAt(day, slot)
  const unchanged = day === assignment.day && slot === assignment.slot && pinned === assignment.pinned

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
      aria-labelledby="move-title"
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
          <h2 className="modal__title" id="move-title">
            {t('move.title')}
          </h2>
          <p className="modal__hint">
            {assignment.disciplineName}, {assignment.topicName}. {t(`kinds.${assignment.kind}`)},{' '}
            {t(`week.short.${assignment.week}`)}, {t('move.current', { day: t(`days.${assignment.day}`), slot: assignment.slot })}
          </p>
        </div>

        <div className="move__grid">
          <label className="field">
            <span className="field__label">{t('move.day')}</span>
            <select className="input" value={day} onChange={(event) => setDay(event.target.value as ScheduleDay)}>
              {days.map((value) => (
                <option key={value} value={value}>
                  {t(`days.${value}`)}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span className="field__label">{t('move.slot')}</span>
            <select className="input" value={slot} onChange={(event) => setSlot(Number(event.target.value))}>
              {slots.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="move__check">
          <input type="checkbox" checked={pinned} onChange={(event) => setPinned(event.target.checked)} />
          <span>{t('move.pinned')}</span>
        </label>

        {conflict ? (
          <p className="modal__error" role="alert">
            {t('move.conflict', { discipline: conflict.disciplineName, group: conflict.groupNames.join(', ') })}
          </p>
        ) : null}

        {failed ? (
          <p className="modal__error" role="alert">
            {t('move.failed')}
          </p>
        ) : null}

        <div className="modal__actions">
          <Key
            variant="primary"
            loading={pending}
            disabled={Boolean(conflict) || unchanged}
            onClick={() => {
              setFailed(false)
              void onConfirm(day, slot, pinned).catch(() => setFailed(true))
            }}
          >
            {t('move.submit')}
          </Key>
          <Key variant="quiet" onClick={onCancel} disabled={pending}>
            {t('move.cancel')}
          </Key>
        </div>
      </div>
    </dialog>
  )
}
