import { useTranslation } from 'react-i18next'
import type { Assignment, ScheduleDay, ScheduleVersion, WeekParity } from '../../api/types'

const days: ScheduleDay[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat']

const matchesFocus = (assignment: Assignment, focus: string) => {
  if (!focus) return true
  if (focus.startsWith('group:')) return assignment.groupIds.includes(focus.slice(6))
  if (focus.startsWith('teacher:')) return assignment.teacherId === focus.slice(8)
  if (focus.startsWith('room:')) return assignment.roomId === focus.slice(5)
  return true
}

/** Узкий экран: сетка превращается в список по дням, пары идут по порядку. */
export function ScheduleAgenda({
  version,
  week,
  focus,
  onOpen,
}: {
  version: ScheduleVersion
  week: WeekParity
  focus: string
  onOpen: (assignment: Assignment) => void
}) {
  const { t } = useTranslation('schedule')
  const items = version.assignments.filter((assignment) => assignment.week === week)

  return (
    <div className="agenda">
      {days.map((day) => {
        const dayItems = items.filter((assignment) => assignment.day === day).sort((a, b) => a.slot - b.slot)
        if (dayItems.length === 0) return null

        return (
          <section className="agenda__day" key={day} aria-labelledby={`agenda-${day}`}>
            <h3 className="agenda__title" id={`agenda-${day}`}>
              {t(`days.${day}`)}
            </h3>
            <ul className="agenda__list">
              {dayItems.map((assignment) => (
                <li key={assignment.id}>
                  <button
                    type="button"
                    className={matchesFocus(assignment, focus) ? 'agenda__item' : 'agenda__item agenda__item--dim'}
                    onClick={() => onOpen(assignment)}
                  >
                    <span className="agenda__slot mono">{assignment.slot}</span>
                    <span className="agenda__body">
                      <span className="agenda__lesson">
                        {assignment.disciplineName}, {assignment.topicName}
                      </span>
                      <span className="agenda__meta">
                        {t(`kinds.${assignment.kind}`)}, {assignment.groupNames.join(', ')},{' '}
                        {assignment.roomName ?? t('card.noRoom')}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
