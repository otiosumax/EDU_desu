import type { Discipline, PlanHours, Proposal, StructureWarning, Topic } from '../api/types'

/**
 * Арифметика структуры (ARCHITECTURE §8.1). Чистые функции: их использует и экран,
 * и мок-сервер, поэтому правила распределения не расходятся.
 */

/** Метод наибольших остатков: сумма по построению равна total. */
export function distribute(total: number, weights: number[]): number[] {
  const sum = weights.reduce((acc, value) => acc + value, 0)
  if (total <= 0 || sum <= 0) return weights.map(() => 0)

  const quotas = weights.map((weight) => (total * weight) / sum)
  const counts = quotas.map((quota) => Math.floor(quota))
  let remainder = total - counts.reduce((acc, value) => acc + value, 0)

  const order = quotas
    .map((quota, index) => ({ index, fraction: quota - Math.floor(quota) }))
    .sort((a, b) => b.fraction - a.fraction || a.index - b.index)

  let cursor = 0
  while (remainder > 0) {
    counts[order[cursor % order.length].index] += 1
    remainder -= 1
    cursor += 1
  }

  return counts
}

export const topicHours = (topic: Pick<Topic, 'lecture' | 'seminar' | 'practice' | 'independent'>) =>
  (topic.lecture + topic.seminar + topic.practice) * 2 + topic.independent

export interface PlanTopic {
  name: string
  weight: number
}

export interface PlanDiscipline {
  id: string
  name: string
  code: string
  hours: PlanHours
  topics: PlanTopic[]
}

export function buildDiscipline(plan: PlanDiscipline): Discipline {
  const weights = plan.topics.map((topic) => topic.weight)
  const lectures = distribute(Math.floor(plan.hours.lecture / 2), weights)
  const seminars = distribute(Math.floor(plan.hours.seminar / 2), weights)
  const practices = distribute(Math.floor(plan.hours.practice / 2), weights)
  const independent = distribute(plan.hours.independent, weights)

  return {
    id: plan.id,
    name: plan.name,
    code: plan.code,
    plan: { ...plan.hours },
    topics: plan.topics.map((topic, index) => {
      const counts = {
        lecture: lectures[index],
        seminar: seminars[index],
        practice: practices[index],
        independent: independent[index],
      }
      return {
        id: `${plan.id}-t${index + 1}`,
        name: topic.name,
        weight: topic.weight,
        ...counts,
        hours: topicHours(counts),
        source: 'program' as const,
      }
    }),
  }
}

/** Пересчёт занятий по текущим весам: план и темы остаются, числа пересобираются. */
export function redistributeDiscipline(discipline: Discipline): Discipline {
  const weights = discipline.topics.map((topic) => topic.weight)
  const lectures = distribute(Math.floor(discipline.plan.lecture / 2), weights)
  const seminars = distribute(Math.floor(discipline.plan.seminar / 2), weights)
  const practices = distribute(Math.floor(discipline.plan.practice / 2), weights)
  const independent = distribute(discipline.plan.independent, weights)

  return {
    ...discipline,
    topics: discipline.topics.map((topic, index) => {
      const counts = {
        lecture: lectures[index],
        seminar: seminars[index],
        practice: practices[index],
        independent: independent[index],
      }
      return { ...topic, ...counts, hours: topicHours(counts) }
    }),
  }
}

/** Применение предложения модели: веса меняются, занятия пересобираются, источник — модель. */
export function applyProposal(discipline: Discipline, proposal: Proposal): Discipline {
  const weights = new Map(proposal.topics.map((topic) => [topic.topicId, topic.weight]))

  const withWeights: Discipline = {
    ...discipline,
    topics: discipline.topics.map((topic) => {
      const weight = weights.get(topic.id)
      if (weight === undefined) return topic
      return { ...topic, weight: Math.max(1, weight), source: 'model' }
    }),
  }

  return redistributeDiscipline(withWeights)
}

const typeLabels = { lecture: 'лекции', seminar: 'семинары', practice: 'практики' } as const

export function computeWarnings(disciplines: Discipline[]): StructureWarning[] {
  const warnings: StructureWarning[] = []

  for (const discipline of disciplines) {
    for (const type of ['lecture', 'seminar', 'practice'] as const) {
      const planned = discipline.plan[type]
      const distributed = discipline.topics.reduce((acc, topic) => acc + topic[type], 0) * 2

      if (planned % 2 !== 0) {
        warnings.push({
          id: `${discipline.id}-odd-${type}`,
          severity: 'soft',
          disciplineId: discipline.id,
          topicId: null,
          text: `«${discipline.name}»: ${planned} ч по виду «${typeLabels[type]}» не делятся на пары`,
        })
      }

      if (distributed !== planned) {
        warnings.push({
          id: `${discipline.id}-diff-${type}`,
          severity: 'hard',
          disciplineId: discipline.id,
          topicId: null,
          text: `«${discipline.name}»: распределено ${distributed} ч, план ${planned} ч`,
        })
      }
    }

    for (const topic of discipline.topics) {
      if (topic.lecture + topic.seminar + topic.practice === 0) {
        warnings.push({
          id: `${discipline.id}-${topic.id}-empty`,
          severity: 'soft',
          disciplineId: discipline.id,
          topicId: topic.id,
          text: `Тема «${topic.name}» без занятий`,
        })
      }
    }
  }

  return warnings
}

export type ReconcileType = keyof PlanHours

export interface ReconcileRow {
  planned: number
  distributed: number
  diff: number
}

export function reconcile(discipline: Discipline): Record<ReconcileType, ReconcileRow> {
  const distributed = {
    lecture: discipline.topics.reduce((acc, topic) => acc + topic.lecture, 0) * 2,
    seminar: discipline.topics.reduce((acc, topic) => acc + topic.seminar, 0) * 2,
    practice: discipline.topics.reduce((acc, topic) => acc + topic.practice, 0) * 2,
    independent: discipline.topics.reduce((acc, topic) => acc + topic.independent, 0),
  }

  return {
    lecture: row(discipline.plan.lecture, distributed.lecture),
    seminar: row(discipline.plan.seminar, distributed.seminar),
    practice: row(discipline.plan.practice, distributed.practice),
    independent: row(discipline.plan.independent, distributed.independent),
  }
}

const row = (planned: number, distributed: number): ReconcileRow => ({
  planned,
  distributed,
  diff: distributed - planned,
})

export const isBalanced = (discipline: Discipline) =>
  Object.values(reconcile(discipline)).every((entry) => entry.diff === 0)

export function totals(disciplines: Discipline[]) {
  const planned = disciplines.reduce(
    (acc, discipline) => acc + Object.values(discipline.plan).reduce((sum, value) => sum + value, 0),
    0,
  )
  const distributed = disciplines.reduce(
    (acc, discipline) => acc + discipline.topics.reduce((sum, topic) => sum + topic.hours, 0),
    0,
  )
  return { planned, distributed }
}
