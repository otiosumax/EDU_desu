import type { Assignment } from '../../api/types'

export type DiffKind = 'moved' | 'added' | 'removed'

export interface DiffRow {
  key: string
  label: string
  kind: DiffKind
  from: Assignment | null
  to: Assignment | null
}

const baseKey = (assignment: Assignment) =>
  `${assignment.disciplineId}|${assignment.topicName}|${assignment.kind}|${assignment.groupIds.join(',')}`

const sameSpot = (a: Assignment, b: Assignment) =>
  a.week === b.week && a.day === b.day && a.slot === b.slot && a.roomId === b.roomId

const group = (list: Assignment[]) => {
  const map = new Map<string, Assignment[]>()
  for (const assignment of list) {
    const key = baseKey(assignment)
    map.set(key, [...(map.get(key) ?? []), assignment])
  }
  return map
}

/** Сравнение версий по паре «дисциплина, тема, вид, поток»: совпадения считаются по порядку. */
export function diffAssignments(before: Assignment[], after: Assignment[]): DiffRow[] {
  const left = group(before)
  const right = group(after)
  const keys = new Set([...left.keys(), ...right.keys()])
  const rows: DiffRow[] = []

  for (const key of keys) {
    const from = left.get(key) ?? []
    const to = right.get(key) ?? []
    const count = Math.max(from.length, to.length)

    for (let index = 0; index < count; index += 1) {
      const a = from[index] ?? null
      const b = to[index] ?? null
      if (a && b && sameSpot(a, b)) continue

      const kind: DiffKind = a && b ? 'moved' : b ? 'added' : 'removed'
      const sample = a ?? b
      rows.push({
        key: `${key}#${index}`,
        label: sample ? `${sample.disciplineName}, ${sample.topicName}` : '',
        kind,
        from: a,
        to: b,
      })
    }
  }

  return rows.sort((a, b) => a.kind.localeCompare(b.kind) || a.label.localeCompare(b.label))
}
