import i18n, { type Resource } from 'i18next'
import { initReactI18next } from 'react-i18next'

// Каталоги лежат по пути locales/<язык>/<namespace>.json.
// Новый язык — новая папка: регистрация в коде не нужна, при сборке подхватится сама.
const files = import.meta.glob<{ default: Record<string, unknown> }>('./locales/*/*.json', {
  eager: true,
})

type Catalog = Record<string, Record<string, unknown>>
const resources: Catalog = {}
for (const [path, mod] of Object.entries(files)) {
  const match = /\.\/locales\/([^/]+)\/([^/]+)\.json$/.exec(path)
  if (!match) continue
  const [, lng, ns] = match
  resources[lng] ??= {}
  resources[lng][ns] = mod.default
}

export const availableLangs = Object.keys(resources)
const fallback = 'ru'
const initial = availableLangs.includes(fallback) ? fallback : availableLangs[0]

void i18n.use(initReactI18next).init({
  resources: resources as unknown as Resource,
  lng: initial,
  fallbackLng: initial,
  supportedLngs: availableLangs,
  ns: Object.keys(resources[initial] ?? {}),
  defaultNS: 'common',
  interpolation: { escapeValue: false },
  returnNull: false,
})

i18n.on('languageChanged', (lng) => {
  document.documentElement.lang = lng
})

export default i18n
