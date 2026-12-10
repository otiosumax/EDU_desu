#!/usr/bin/env node
// Ant Design принимает только hex/rgb: fast-color не разбирает ни oklch(), ни var().
// Поэтому семена для ConfigProvider выводятся из tokens.css, а не пишутся руками.
// Запуск: node scripts/gen-antd-tokens.mjs [--check]
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const tokensPath = join(root, 'src/styles/tokens.css')
const outPath = join(root, 'src/app/antd-seed.generated.ts')

function oklchToHex(L, C, H) {
  const h = (H * Math.PI) / 180
  const a = C * Math.cos(h)
  const b = C * Math.sin(h)
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b
  const s_ = L - 0.0894841775 * a - 1.291485548 * b
  const l = l_ ** 3
  const m = m_ ** 3
  const s = s_ ** 3
  const linear = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ]
  const encode = (c) => {
    const v = c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055
    return Math.round(Math.min(1, Math.max(0, v)) * 255)
  }
  return (
    '#' +
    linear
      .map(encode)
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  )
}

const camel = (name) => name.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase())

const src = readFileSync(tokensPath, 'utf8')
const re = /--color-([a-z0-9-]+):\s*oklch\(([\d.]+)%\s+([\d.]+)\s+([\d.]+)\)/g
const seeds = new Map()
for (const m of src.matchAll(re)) {
  const key = camel(m[1])
  if (seeds.has(key)) continue
  seeds.set(key, oklchToHex(Number(m[2]) / 100, Number(m[3]), Number(m[4])))
}

if (seeds.size === 0) {
  console.error('не найдено ни одного oklch() в src/styles/tokens.css')
  process.exit(1)
}

const body = [...seeds.entries()]
  .map(([k, v]) => `  ${k}: '${v}',`)
  .join('\n')
const out = `/* Сгенерировано scripts/gen-antd-tokens.mjs из src/styles/tokens.css.
 * Ant не разбирает oklch(), поэтому здесь hex-эквиваленты токенов.
 * Правки вручную будут перезаписаны; меняйте tokens.css. */
export const antdSeed = {
${body}
} as const
`

if (process.argv.includes('--check')) {
  const current = existsSync(outPath) ? readFileSync(outPath, 'utf8') : ''
  if (current !== out) {
    console.error('antd-seed.generated.ts устарел: запустите npm run tokens')
    process.exit(1)
  }
  console.log('antd-семена совпадают с tokens.css')
  process.exit(0)
}

mkdirSync(dirname(outPath), { recursive: true })
writeFileSync(outPath, out)
console.log(`записано ${seeds.size} семян в src/app/antd-seed.generated.ts`)
