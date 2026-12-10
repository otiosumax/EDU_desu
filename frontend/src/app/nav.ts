export interface Destination {
  id: string
  to: string
  labelKey: string
  end?: boolean
}

export const destinations: Destination[] = [
  { id: 'programs', to: '/', labelKey: 'nav.programs', end: true },
  { id: 'catalogs', to: '/catalogs/disciplines', labelKey: 'nav.catalogs' },
  { id: 'imports', to: '/imports', labelKey: 'nav.imports' },
  { id: 'settings', to: '/settings', labelKey: 'nav.settings' },
]

export const devDestinations: Destination[] = import.meta.env.DEV
  ? [{ id: 'styleguide', to: '/styleguide', labelKey: 'nav.styleguide' }]
  : []
