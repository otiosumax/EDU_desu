#!/usr/bin/env node
// Интерфейсные строки живут только в каталогах src/i18n.
// Скрипт падает, если кириллица появилась в .ts/.tsx вне разрешённых папок.
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const src = join(root, 'src')
// src/i18n — каталоги; src/mocks и src/domain — тексты, которые в реальной системе
// приходят от сервера (предупреждения валидатора, ошибки строк), а не копирайт интерфейса.
const allowed = ['src/i18n', 'src/mocks', 'src/domain']
const testFile = /\.test\.(ts|tsx)$/
const ext = new Set(['.ts', '.tsx'])
const cyrillic = /[А-Яа-яЁё]/

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) return walk(full)
    return ext.has(entry.name.slice(entry.name.lastIndexOf('.'))) ? [full] : []
  })
}

// Комментарии — документация для разработчика, а не текст интерфейса.
function stripComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:])\/\/[^\n]*/g, (m, p) => p + ' '.repeat(m.length - p.length))
}

const problems = []
for (const file of walk(src)) {
  const rel = relative(root, file)
  if (allowed.some((prefix) => rel.startsWith(prefix))) continue
  if (testFile.test(rel)) continue
  const lines = stripComments(readFileSync(file, 'utf8')).split('\n')
  lines.forEach((line, index) => {
    if (cyrillic.test(line)) problems.push(`${rel}:${index + 1}  ${line.trim().slice(0, 90)}`)
  })
}

if (problems.length > 0) {
  console.error('Кириллица вне src/i18n:')
  for (const problem of problems) console.error('  ' + problem)
  console.error(`\n${problems.length} строк(и). Строки интерфейса переносятся в каталог.`)
  process.exit(1)
}

console.log('check-i18n: строки интерфейса только в каталогах')
