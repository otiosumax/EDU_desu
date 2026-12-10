import { Fragment, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { CatalogItem } from '../../api/types'
import { useCatalogMutations } from '../../api/queries/catalogs'
import { Key } from '../../shared/Key'
import { days, pairs, slotKey } from './config'

export function AvailabilityPanel({ teacher, onClose }: { teacher: CatalogItem; onClose: () => void }) {
  const { t } = useTranslation('catalog')
  const mutations = useCatalogMutations('teachers')

  const initial = Array.isArray(teacher.availability) ? (teacher.availability as string[]) : []
  const [enabled, setEnabled] = useState<string[]>(initial)
  const [failed, setFailed] = useState(false)

  const toggle = async (key: string) => {
    const previous = enabled
    const next = previous.includes(key) ? previous.filter((value) => value !== key) : [...previous, key]
    setEnabled(next)
    setFailed(false)
    try {
      await mutations.update.mutateAsync({ id: teacher.id, patch: { availability: next } })
    } catch {
      setEnabled(previous)
      setFailed(true)
    }
  }

  const title = t('availability.title', { name: teacher.name })

  return (
    <section className="availability cut cut--pad" aria-labelledby="availability-title">
      <header className="availability__head">
        <h2 className="availability__title" id="availability-title">
          {title}
        </h2>
        <Key size="sm" variant="quiet" onClick={onClose}>
          {t('availability.close')}
        </Key>
      </header>

      <p className="availability__hint">{t('availability.hint')}</p>

      <div className="availability__grid" role="group" aria-label={title}>
        <span className="availability__corner" />
        {days.map((day) => (
          <span className="availability__day" key={day}>
            {t(`availability.day.${day}`)}
          </span>
        ))}

        {pairs.map((pair) => (
          <Fragment key={pair}>
            <span className="availability__pair">{pair}</span>
            {days.map((day) => {
              const key = slotKey(day, pair)
              const on = enabled.includes(key)
              return (
                <button
                  key={key}
                  type="button"
                  className={on ? 'availability__cell availability__cell--on' : 'availability__cell'}
                  aria-pressed={on}
                  aria-label={t('availability.cell', { day: t(`availability.day.${day}`), pair })}
                  onClick={() => void toggle(key)}
                />
              )
            })}
          </Fragment>
        ))}
      </div>

      <p className="availability__status" role="status">
        {failed ? t('availability.failed') : ''}
      </p>
    </section>
  )
}
