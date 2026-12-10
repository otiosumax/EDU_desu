import { describe, expect, it } from 'vitest'
import type { PlanDiscipline } from './structure'
import { applyProposal, buildDiscipline, computeWarnings, distribute, reconcile, redistributeDiscipline } from './structure'

const plan: PlanDiscipline = {
  id: 'disc-test',
  name: 'Тестовая дисциплина',
  code: 'Т-01',
  hours: { lecture: 18, seminar: 18, practice: 18, independent: 36 },
  topics: [
    { name: 'Первая', weight: 2 },
    { name: 'Вторая', weight: 3 },
    { name: 'Третья', weight: 1 },
    { name: 'Четвёртая', weight: 2 },
  ],
}

describe('distribute', () => {
  it('сумма совпадает с планом', () => {
    const counts = distribute(9, [2, 3, 1, 2])
    expect(counts.reduce((acc, value) => acc + value, 0)).toBe(9)
  })

  it('остаток уходит теме с наибольшей дробной частью', () => {
    expect(distribute(9, [2, 3, 1, 2])).toEqual([2, 4, 1, 2])
  })

  it('при равных дробях выигрывает первая тема', () => {
    expect(distribute(1, [1, 1])).toEqual([1, 0])
  })

  it('нулевые веса дают нули', () => {
    expect(distribute(5, [0, 0])).toEqual([0, 0])
  })
})

describe('buildDiscipline', () => {
  it('сводит план по каждому виду', () => {
    const discipline = buildDiscipline(plan)
    const totals = reconcile(discipline)
    for (const type of ['lecture', 'seminar', 'practice', 'independent'] as const) {
      expect(totals[type].diff).toBe(0)
    }
    expect(computeWarnings([discipline])).toEqual([])
  })

  it('правка занятия ломает сверку и даёт жёсткое предупреждение', () => {
    const discipline = buildDiscipline(plan)
    discipline.topics[0].lecture -= 1
    discipline.topics[0].hours -= 2

    const warnings = computeWarnings([discipline])
    expect(warnings.some((warning) => warning.severity === 'hard')).toBe(true)
  })

  it('предложение модели меняет веса, источник и пересобирает занятия', () => {
    const discipline = buildDiscipline(plan)
    const proposal = {
      id: 'pr-1',
      disciplineId: discipline.id,
      model: 'mock',
      promptVersion: 'v3',
      remark: null,
      createdAt: '2026-12-10T00:00:00Z',
      topics: discipline.topics.map((topic, index) => ({
        topicId: topic.id,
        weight: index === 0 ? 5 : topic.weight,
        rationale: 'причина',
      })),
    }

    const applied = applyProposal(discipline, proposal)
    expect(applied.topics[0].weight).toBe(5)
    expect(applied.topics[0].source).toBe('model')
    expect(reconcile(applied).lecture.diff).toBe(0)
  })

  it('перераспределение возвращает сверку к нулю', () => {
    const discipline = buildDiscipline(plan)
    discipline.topics[0].lecture = 0
    discipline.topics[1].lecture = 20

    const fixed = redistributeDiscipline(discipline)
    expect(reconcile(fixed).lecture.diff).toBe(0)
  })
})
