import { delay, http, HttpResponse } from 'msw'
import type { CatalogItem, CatalogKind } from '../api/types'
import { demoCatalogs } from './catalogs'

const kinds: CatalogKind[] = ['disciplines', 'teachers', 'groups', 'rooms', 'time-slots']
const stores: Record<CatalogKind, CatalogItem[]> = structuredClone(demoCatalogs)

let sequence = 100

const isKind = (value: string): value is CatalogKind => kinds.includes(value as CatalogKind)

function invalid(message: string) {
  return HttpResponse.json({ message }, { status: 400 })
}

export const catalogHandlers = kinds.flatMap((kind) => [
  http.get(`/api/${kind}`, async () => {
    await delay(220)
    return HttpResponse.json({ items: stores[kind] })
  }),

  http.post(`/api/${kind}`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>
    const name = String(body.name ?? '').trim()
    if (!name) return invalid('name is required')

    const item: CatalogItem = { id: `${kind}-${++sequence}`, name }
    for (const [key, value] of Object.entries(body)) {
      if (key === 'id') continue
      if (typeof value === 'string' || typeof value === 'number') item[key] = value
      if (Array.isArray(value)) item[key] = value.map(String)
    }

    await delay(180)
    stores[kind].push(item)
    return HttpResponse.json(item, { status: 201 })
  }),

  http.patch(`/api/${kind}/:id`, async ({ params, request }) => {
    const id = String(params.id)
    const store = stores[kind]
    const index = store.findIndex((entry) => entry.id === id)
    if (index < 0) return HttpResponse.json({ message: 'not found' }, { status: 404 })

    const body = (await request.json()) as Record<string, unknown>
    const current = store[index]
    const next: CatalogItem = { ...current, id }

    for (const [key, value] of Object.entries(body)) {
      if (key === 'id') continue
      if (Array.isArray(value)) next[key] = value.map(String)
      else if (typeof value === 'string' || typeof value === 'number') next[key] = value
    }

    await delay(160)
    store[index] = next
    return HttpResponse.json(next)
  }),

  http.delete(`/api/${kind}/:id`, async ({ params }) => {
    const id = String(params.id)
    const store = stores[kind]
    const index = store.findIndex((entry) => entry.id === id)
    if (index < 0) return HttpResponse.json({ message: 'not found' }, { status: 404 })
    await delay(160)
    store.splice(index, 1)
    return new HttpResponse(null, { status: 204 })
  }),
])

export { isKind }
