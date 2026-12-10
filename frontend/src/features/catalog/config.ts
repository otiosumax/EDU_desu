import type { CatalogKind } from '../../api/types'

export interface CatalogField {
  key: string
  labelKey: string
  type: 'text' | 'number' | 'select'
  optionsKey?: string
  mono?: boolean
  width?: number
}

export const kinds: CatalogKind[] = ['disciplines', 'teachers', 'groups', 'rooms', 'time-slots']

export const catalogFields: Record<CatalogKind, CatalogField[]> = {
  disciplines: [
    { key: 'name', labelKey: 'fields.name', type: 'text', width: 360 },
    { key: 'code', labelKey: 'fields.code', type: 'text', mono: true, width: 140 },
    { key: 'semester', labelKey: 'fields.semester', type: 'number', mono: true, width: 120 },
  ],
  teachers: [
    { key: 'name', labelKey: 'fields.name', type: 'text', width: 300 },
    { key: 'position', labelKey: 'fields.position', type: 'select', optionsKey: 'options.position', width: 220 },
    { key: 'rate', labelKey: 'fields.rate', type: 'select', optionsKey: 'options.rate', mono: true, width: 110 },
  ],
  groups: [
    { key: 'name', labelKey: 'fields.name', type: 'text', width: 180 },
    { key: 'direction', labelKey: 'fields.direction', type: 'text', mono: true, width: 150 },
    { key: 'course', labelKey: 'fields.course', type: 'number', mono: true, width: 100 },
    { key: 'size', labelKey: 'fields.size', type: 'number', mono: true, width: 120 },
  ],
  rooms: [
    { key: 'name', labelKey: 'fields.name', type: 'text', width: 160 },
    { key: 'campus', labelKey: 'fields.campus', type: 'select', optionsKey: 'options.campus', width: 110 },
    { key: 'capacity', labelKey: 'fields.capacity', type: 'number', mono: true, width: 130 },
    { key: 'computers', labelKey: 'fields.computers', type: 'number', mono: true, width: 140 },
  ],
  'time-slots': [
    { key: 'index', labelKey: 'fields.pair', type: 'number', mono: true, width: 100 },
    { key: 'startsAt', labelKey: 'fields.startsAt', type: 'text', mono: true, width: 140 },
    { key: 'endsAt', labelKey: 'fields.endsAt', type: 'text', mono: true, width: 140 },
  ],
}

export const days = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const
export const pairs = [1, 2, 3, 4, 5, 6, 7] as const

export const slotKey = (day: string, pair: number) => `${day}-${pair}`
