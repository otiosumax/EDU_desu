import { describe, expect, it } from 'vitest'
import { safeReturnTo } from './returnTo'

describe('safeReturnTo', () => {
  const cases: Array<[string | null, string]> = [
    [null, '/'],
    ['', '/'],
    ['/programs/1/structure?tab=hours#top', '/programs/1/structure?tab=hours#top'],
    ['/styleguide', '/styleguide'],
    ['https://evil.com/login', '/'],
    ['//evil.com', '/'],
    ['/\\evil.com', '/'],
    ['programs', '/'],
    [' /programs', '/'],
    ['javascript:alert(1)', '/'],
  ]

  for (const [input, expected] of cases) {
    it(`${JSON.stringify(input)} → ${expected}`, () => {
      expect(safeReturnTo(input)).toBe(expected)
    })
  }
})
