import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { Program } from '../../api/types'
import { StatusText, VersionTag } from '../../shared/Surfaces'
import { isScheduleStale } from './state'

const dateFormat = new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: '2-digit', year: '2-digit' })

/** Узкий экран: реестр становится списком, каждая строка — блок с подписями. */
export function ProgramsList({ items }: { items: Program[] }) {
  const { t } = useTranslation('programs')
  const { t: tc } = useTranslation()

  return (
    <ul className="registry">
      {items.map((program) => (
        <li key={program.id} className="registry__item">
          <Link className="registry__title" to={`/programs/${program.id}/structure`}>
            {program.title}
          </Link>
          <span className="registry__meta">
            {program.direction}, {program.year}, {dateFormat.format(new Date(program.updatedAt))}
          </span>
          <span className="registry__states">
            <span className="registry__state">
              <span className="registry__label">{t('columns.structure')}</span>
              {program.structure ? (
                <VersionTag state={program.structure.state} label={tc(`version.${program.structure.state}`)} />
              ) : (
                <span className="cell-empty">{t('none')}</span>
              )}
            </span>
            <span className="registry__state">
              <span className="registry__label">{t('columns.schedule')}</span>
              {!program.schedule ? (
                <span className="cell-empty">{t('none')}</span>
              ) : isScheduleStale(program) ? (
                <StatusText tone="hard">{t('stale')}</StatusText>
              ) : (
                <VersionTag state={program.schedule.state} label={tc(`version.${program.schedule.state}`)} />
              )}
            </span>
          </span>
        </li>
      ))}
    </ul>
  )
}
