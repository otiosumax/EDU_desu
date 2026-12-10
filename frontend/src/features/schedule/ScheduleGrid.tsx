import { useMemo, useState, type ReactNode } from 'react'
import { Fragment } from 'react'
import { DndContext, DragOverlay, PointerSensor, pointerWithin, useDroppable, useSensor, useSensors } from '@dnd-kit/core'
import { useTranslation } from 'react-i18next'
import type { Assignment, ScheduleDay, ScheduleVersion, WeekParity } from '../../api/types'
import { AssignmentCard, CardPreview } from './AssignmentCard'

const days: ScheduleDay[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat']
const slots = [1, 2, 3, 4, 5, 6, 7]

const cellId = (day: ScheduleDay, slot: number) => `${day}-${slot}`

function Cell({
  id,
  children,
  week,
}: {
  id: string
  children: ReactNode
  week: WeekParity
}) {
  const { setNodeRef, isOver } = useDroppable({ id })
  return (
    <div
      ref={setNodeRef}
      className={isOver ? 'grid__cell grid__cell--over' : 'grid__cell'}
      data-week={week}
    >
      {children}
    </div>
  )
}

export function ScheduleGrid({
  version,
  week,
  focus,
  onOpen,
  onDrop,
}: {
  version: ScheduleVersion
  week: WeekParity
  focus: string
  onOpen: (assignment: Assignment) => void
  onDrop: (assignmentId: string, day: ScheduleDay, slot: number) => void
}) {
  const { t } = useTranslation('schedule')
  const [activeId, setActiveId] = useState<string | null>(null)
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }))

  const byCell = useMemo(() => {
    const map = new Map<string, Assignment[]>()
    for (const assignment of version.assignments) {
      if (assignment.week !== week) continue
      const key = cellId(assignment.day, assignment.slot)
      map.set(key, [...(map.get(key) ?? []), assignment])
    }
    return map
  }, [version.assignments, week])

  const matches = (assignment: Assignment) => {
    if (!focus) return true
    if (focus.startsWith('group:')) return assignment.groupIds.includes(focus.slice(6))
    if (focus.startsWith('teacher:')) return assignment.teacherId === focus.slice(8)
    if (focus.startsWith('room:')) return assignment.roomId === focus.slice(5)
    return true
  }

  const active = version.assignments.find((assignment) => assignment.id === activeId) ?? null

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={pointerWithin}
      onDragStart={(event) => setActiveId(String(event.active.id))}
      onDragCancel={() => setActiveId(null)}
      onDragEnd={(event) => {
        setActiveId(null)
        const over = event.over?.id
        if (!over) return
        const [day, slot] = String(over).split('-')
        onDrop(String(event.active.id), day as ScheduleDay, Number(slot))
      }}
    >
      <div className="grid" role="grid" aria-label={t('grid.label')}>
        <span className="grid__corner" />
        {days.map((day) => (
          <span className="grid__day" role="columnheader" key={day}>
            {t(`days.${day}`)}
          </span>
        ))}

        {slots.map((slot) => (
          <Fragment key={slot}>
            <span className="grid__slot" role="rowheader">
              {slot}
            </span>
            {days.map((day) => {
              const items = byCell.get(cellId(day, slot)) ?? []
              return (
                <Cell key={cellId(day, slot)} id={cellId(day, slot)} week={week}>
                  {items.map((assignment) => (
                    <AssignmentCard
                      key={assignment.id}
                      assignment={assignment}
                      dimmed={!matches(assignment)}
                      onOpen={() => onOpen(assignment)}
                    />
                  ))}
                </Cell>
              )
            })}
          </Fragment>
        ))}
      </div>

      <DragOverlay>{active ? <CardPreview assignment={active} /> : null}</DragOverlay>
    </DndContext>
  )
}
