import { useDraggable } from '@dnd-kit/core'
import { useTranslation } from 'react-i18next'
import type { Assignment } from '../../api/types'

function CardBody({ assignment }: { assignment: Assignment }) {
  const { t } = useTranslation('schedule')
  return (
    <>
      <span className="card__head">
        <span className="card__kind" aria-hidden="true">
          {t(`kindsShort.${assignment.kind}`)}
        </span>
        <span className="card__title">{assignment.disciplineName}</span>
      </span>
      <span className="card__meta">
        {assignment.groupNames.join(', ')}, {assignment.roomName ?? t('card.noRoom')}
      </span>
    </>
  )
}

export function AssignmentCard({
  assignment,
  dimmed,
  onOpen,
}: {
  assignment: Assignment
  dimmed: boolean
  onOpen: () => void
}) {
  const { t } = useTranslation('schedule')
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: assignment.id })

  const classes = ['card', assignment.pinned && 'card--pinned', dimmed && 'card--dim', isDragging && 'card--dragging']
    .filter(Boolean)
    .join(' ')

  return (
    <button
      ref={setNodeRef}
      type="button"
      className={classes}
      style={transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined}
      aria-label={`${assignment.disciplineName}, ${assignment.topicName}, ${t(`kinds.${assignment.kind}`)}, ${assignment.groupNames.join(', ')}, ${assignment.roomName ?? ''}`}
      onClick={onOpen}
      {...listeners}
      {...attributes}
    >
      <CardBody assignment={assignment} />
    </button>
  )
}

export function CardPreview({ assignment }: { assignment: Assignment }) {
  return (
    <div className="card card--preview">
      <CardBody assignment={assignment} />
    </div>
  )
}
