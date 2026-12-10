import type { Role } from '../api/types'

export const ACTIONS = ['approve', 'edit', 'generate', 'export', 'import', 'settings'] as const
export type Action = (typeof ACTIONS)[number]

// Одна таблица на весь интерфейс: сервер проверяет права сам, здесь решается только
// что показать и что объяснить. Роль viewer появится строкой, без правок компонентов.
const GRANTS: Record<Role, Action[]> = {
  admin: ['approve', 'edit', 'generate', 'export', 'import', 'settings'],
  viewer: [],
}

export function can(role: Role | undefined | null, action: Action): boolean {
  if (!role) return false
  return GRANTS[role]?.includes(action) ?? false
}
