import { describe, expect, it } from 'vitest'

import { screenshotName } from '@/capture/screenshotName.js'

const nameOf = (route: string): string =>
  screenshotName({
    route,
    viewport: { width: 1440, height: 900 },
    colorScheme: 'light',
  })

describe('screenshotName', () => {
  it.each([
    ['/', 'root'],
    ['/admin/inbox', 'admin_inbox'],
    ['/fixed.html', 'fixed_html'],
  ])('keeps %s readable', (route, name) => {
    expect(nameOf(route)).toBe(`${name}.1440x900.light.png`)
  })
  it('never gives two routes one file, even where case is ignored', () => {
    const routes = [
      '/',
      '/root',
      '/カート',
      '/ログイン',
      '/a/b',
      '/a?b',
      '/a_b',
      '/a/b/',
      '/a//b',
      '/A/b',
      '/a.b',
      '/a.html',
      '/a/html',
      '/a_html',
      `/list?ids=${'1,'.repeat(200)}`,
      `/list?ids=${'1,'.repeat(200)}2`,
    ]
    const names = routes.map((route) => nameOf(route).toLowerCase())
    expect(new Set(names).size).toBe(routes.length)
    for (const name of names) expect(name.length).toBeLessThan(200)
  })
})
