import type {
  Assignment,
  LessonKind,
  ScheduleDay,
  ScheduleRule,
  ScheduleVersion,
  StructureVersion,
  UnplacedLesson,
  WeekParity,
} from '../api/types'

interface Setup {
  groupId: string
  groupName: string
  teacherId: string
  teacherName: string
  roomId: string
  roomName: string
}

// Кому принадлежит дисциплина в демо-наборе: поток, преподаватель, аудитория.
const setup: Record<string, Setup> = {
  'disc-bd': { groupId: 'g-1', groupName: 'ПИ-21-1', teacherId: 't-1', teacherName: 'Иванов Иван Петрович', roomId: 'r-1', roomName: 'А-101' },
  'disc-asd': { groupId: 'g-2', groupName: 'ПИ-21-2', teacherId: 't-2', teacherName: 'Смирнова Анна Сергеевна', roomId: 'r-2', roomName: 'А-215' },
  'disc-bi': { groupId: 'g-3', groupName: 'ПИ-22-1', teacherId: 't-6', teacherName: 'Лебедева Ольга Игоревна', roomId: 'r-3', roomName: 'Б-120' },
  'disc-kr': { groupId: 'g-4', groupName: 'ИБ-20-1', teacherId: 't-8', teacherName: 'Морозова Елена Дмитриевна', roomId: 'r-5', roomName: 'А-305' },
  'disc-sb': { groupId: 'g-4', groupName: 'ИБ-20-1', teacherId: 't-7', teacherName: 'Новиков Артём Валерьевич', roomId: 'r-4', roomName: 'Б-204' },
  'disc-dm': { groupId: 'g-1', groupName: 'ПИ-21-1', teacherId: 't-3', teacherName: 'Кузнецов Пётр Олегович', roomId: 'r-1', roomName: 'А-101' },
  'disc-ta': { groupId: 'g-2', groupName: 'ПИ-21-2', teacherId: 't-4', teacherName: 'Попова Мария Викторовна', roomId: 'r-2', roomName: 'А-215' },
}

const fallback: Setup = {
  groupId: 'g-1',
  groupName: 'ПИ-21-1',
  teacherId: 't-1',
  teacherName: 'Иванов Иван Петрович',
  roomId: 'r-1',
  roomName: 'А-101',
}

export const days: ScheduleDay[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat']
export const weeks: WeekParity[] = ['odd', 'even']
export const slots = [1, 2, 3, 4, 5, 6, 7]

export const kindLabels: Record<LessonKind, string> = {
  lecture: 'лекция',
  seminar: 'семинар',
  practice: 'практика',
}

const cellKey = (week: WeekParity, day: ScheduleDay, slot: number) => `${week}|${day}|${slot}`

interface LessonDraft {
  disciplineId: string
  disciplineName: string
  topicName: string
  kind: LessonKind
  who: Setup
}

export function lessonsOf(version: StructureVersion): LessonDraft[] {
  const lessons: LessonDraft[] = []

  for (const discipline of version.disciplines) {
    const who = setup[discipline.id] ?? fallback
    for (const topic of discipline.topics) {
      for (const kind of ['lecture', 'seminar', 'practice'] as const) {
        for (let index = 0; index < topic[kind]; index += 1) {
          lessons.push({
            disciplineId: discipline.id,
            disciplineName: discipline.name,
            topicName: topic.name,
            kind,
            who,
          })
        }
      }
    }
  }

  return lessons
}

let assignmentSequence = 0
let scheduleSequence = 0

const nextScheduleId = () => `sch-${++scheduleSequence}-${Date.now()}`

/**
 * Жадный алгоритм (§5, базовый вариант): каждая пара идёт в свободную ячейку,
 * где не занят преподаватель, поток и аудитория; день выбирается по наименьшей
 * нагрузке потока, чтобы неделя не сбивалась в понедельник.
 */
export function buildSchedule(version: StructureVersion, status: 'optimal' | 'feasible' = 'optimal'): ScheduleVersion {
  const cells = new Map<string, Assignment[]>()
  const weekLoad = new Map<WeekParity, number>()
  const dayLoad = new Map<string, number>()
  const slotLoad = new Map<string, number>()
  const assignments: Assignment[] = []
  const unplaced: UnplacedLesson[] = []

  for (const lesson of lessonsOf(version)) {
    let best: { week: WeekParity; day: ScheduleDay; slot: number; score: number } | null = null

    for (const week of weeks) {
      for (const day of days) {
        for (const slot of slots) {
          const cell = cells.get(cellKey(week, day, slot)) ?? []
          const clash = cell.some(
            (entry) =>
              entry.teacherId === lesson.who.teacherId ||
              entry.groupIds.includes(lesson.who.groupId) ||
              entry.roomId === lesson.who.roomId,
          )
          if (clash) continue

          // Раскладываем ровно: сначала менее загруженная неделя, затем день, затем пара.
          const score =
            (weekLoad.get(week) ?? 0) * 1000 +
            (dayLoad.get(`${week}|${day}`) ?? 0) * 100 +
            (slotLoad.get(`${week}|${slot}`) ?? 0) * 10 +
            slot
          if (!best || score < best.score) best = { week, day, slot, score }
        }
      }
    }

    if (!best) {
      unplaced.push({
        id: `un-${++assignmentSequence}`,
        disciplineName: lesson.disciplineName,
        topicName: lesson.topicName,
        kind: lesson.kind,
        groupNames: [lesson.who.groupName],
        reason: 'Не осталось ячейки без пересечения по преподавателю или аудитории',
      })
      continue
    }

    const assignment: Assignment = {
      id: `as-${++assignmentSequence}`,
      disciplineId: lesson.disciplineId,
      disciplineName: lesson.disciplineName,
      topicName: lesson.topicName,
      kind: lesson.kind,
      groupIds: [lesson.who.groupId],
      groupNames: [lesson.who.groupName],
      teacherId: lesson.who.teacherId,
      teacherName: lesson.who.teacherName,
      roomId: lesson.who.roomId,
      roomName: lesson.who.roomName,
      week: best.week,
      day: best.day,
      slot: best.slot,
      pinned: false,
    }

    assignments.push(assignment)
    const key = cellKey(best.week, best.day, best.slot)
    cells.set(key, [...(cells.get(key) ?? []), assignment])
    weekLoad.set(best.week, (weekLoad.get(best.week) ?? 0) + 1)
    dayLoad.set(`${best.week}|${best.day}`, (dayLoad.get(`${best.week}|${best.day}`) ?? 0) + 1)
    slotLoad.set(`${best.week}|${best.slot}`, (slotLoad.get(`${best.week}|${best.slot}`) ?? 0) + 1)
  }

  return {
    id: nextScheduleId(),
    programId: version.programId,
    structureId: version.id,
    state: 'draft',
    status: unplaced.length === 0 ? status : 'feasible',
    updatedAt: new Date().toISOString(),
    assignments,
    unplaced,
    warnings:
      unplaced.length === 0
        ? []
        : [
            {
              id: 'soft-unplaced',
              severity: 'soft',
              text: `Не размещено занятий: ${unplaced.length}`,
              assignmentId: null,
            },
          ],
  }
}

/** Тугая версия: две пары остаются в лотке — для проверки лотка неразмещённого. */
export function tighten(schedule: ScheduleVersion): ScheduleVersion {
  const tail = schedule.assignments.slice(-2)
  const kept = schedule.assignments.slice(0, -2)

  return {
    ...schedule,
    status: 'feasible',
    assignments: kept,
    unplaced: [
      ...schedule.unplaced,
      ...tail.map((assignment, index) => ({
        id: `un-tight-${index}`,
        disciplineName: assignment.disciplineName,
        topicName: assignment.topicName,
        kind: assignment.kind,
        groupNames: assignment.groupNames,
        reason: 'Свободных ячеек без пересечения не осталось',
      })),
    ],
    warnings: [
      {
        id: 'soft-unplaced',
        severity: 'soft',
        text: `Не размещено занятий: ${schedule.unplaced.length + tail.length}`,
        assignmentId: null,
      },
    ],
  }
}

/** Неразрешимая задача: только причины из предпроверок, сетки нет. */
export function infeasible(version: StructureVersion): ScheduleVersion {
  const lessons = lessonsOf(version)

  return {
    id: nextScheduleId(),
    programId: version.programId,
    structureId: version.id,
    state: 'draft',
    status: 'infeasible',
    updatedAt: new Date().toISOString(),
    assignments: [],
    unplaced: lessons.map((lesson, index) => ({
      id: `un-${index + 1}`,
      disciplineName: lesson.disciplineName,
      topicName: lesson.topicName,
      kind: lesson.kind,
      groupNames: [lesson.who.groupName],
      reason: 'Задача не имеет решения при текущих ограничениях',
    })),
    warnings: [
      {
        id: 'hard-audience',
        severity: 'hard',
        text: 'Для потока ПИ-21-1 нет аудитории вместимостью 28 и больше в выбранном корпусе',
        assignmentId: null,
      },
      {
        id: 'hard-slots',
        severity: 'hard',
        text: 'У преподавателя Иванов Иван Петрович занятий больше, чем доступных слотов',
        assignmentId: null,
      },
    ],
  }
}

export function findFreeCell(
  placed: Assignment[],
  assignment: Assignment,
  avoid?: { day: ScheduleDay; slot: number },
) {
  for (const week of ['odd', 'even'] as const) {
    for (const day of days) {
      for (const slot of slots) {
        if (avoid && day === avoid.day && slot === avoid.slot) continue
        if (week === assignment.week && day === assignment.day && slot === assignment.slot) continue
        const clash = placed.some(
          (other) =>
            other.week === week &&
            other.day === day &&
            other.slot === slot &&
            (other.teacherId === assignment.teacherId ||
              other.roomId === assignment.roomId ||
              other.groupIds.some((group) => assignment.groupIds.includes(group))),
        )
        if (!clash) return { week, day, slot }
      }
    }
  }
  return null
}

/** Применение правила: нарушающие пары переезжают, закреплённые остаются на месте. */
export function withRule(schedule: ScheduleVersion, rule: ScheduleRule): ScheduleVersion {
  const placed: Assignment[] = []
  const unplaced = [...schedule.unplaced]

  for (const assignment of schedule.assignments) {
    const violates =
      !assignment.pinned &&
      assignment.teacherId === rule.teacherId &&
      assignment.day === rule.day &&
      assignment.slot === rule.slot

    if (!violates) {
      placed.push(assignment)
      continue
    }

    const free = findFreeCell(placed, assignment, { day: rule.day, slot: rule.slot })
    if (free) {
      placed.push({ ...assignment, ...free })
    } else {
      unplaced.push({
        id: `un-rule-${assignment.id}`,
        disciplineName: assignment.disciplineName,
        topicName: assignment.topicName,
        kind: assignment.kind,
        groupNames: assignment.groupNames,
        reason: 'Правило не оставило свободной пары',
      })
    }
  }

  return {
    ...schedule,
    id: nextScheduleId(),
    updatedAt: new Date().toISOString(),
    status: unplaced.length === 0 ? 'optimal' : 'feasible',
    assignments: placed,
    unplaced,
    warnings:
      unplaced.length === 0
        ? []
        : [
            {
              id: 'soft-unplaced',
              severity: 'soft',
              text: `Не размещено занятий: ${unplaced.length}`,
              assignmentId: null,
            },
          ],
  }
}

const dayWords: Record<string, ScheduleDay> = {
  понедельник: 'mon',
  вторник: 'tue',
  среда: 'wed',
  среду: 'wed',
  четверг: 'thu',
  пятница: 'fri',
  пятницу: 'fri',
  суббота: 'sat',
}

export function recognize(schedule: ScheduleVersion, text: string): ScheduleRule | null {
  const lower = text.toLowerCase()
  const teachers = new Map<string, string>()
  for (const assignment of schedule.assignments) teachers.set(assignment.teacherId, assignment.teacherName)

  const teacher = [...teachers.entries()].find(([, name]) =>
    lower.includes(name.toLowerCase().split(' ')[0].toLowerCase()),
  )
  if (!teacher) return null

  const day = Object.entries(dayWords).find(([word]) => lower.includes(word))?.[1] ?? 'tue'
  const pairMatch = /пар[ауые]?\s*(\d)/.exec(lower) ?? /(\d)\s*пар/.exec(lower)
  const slot = pairMatch ? Number(pairMatch[1]) : 3

  return { kind: 'teacher_unavailable', teacherId: teacher[0], teacherName: teacher[1], day, slot }
}
