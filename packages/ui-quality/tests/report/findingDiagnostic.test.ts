import { describe, expect, it } from 'vitest'

import { configFromDocument } from '@/config/configFromDocument.js'
import { routesMatching } from '@/config/routesMatching.js'
import type { Finding } from '@/model/Finding.js'
import { findingDiagnostic } from '@/report/findingDiagnostic.js'
import { toFinding } from '@/report/toFinding.js'
import { uncoveredRouteFindings } from '@/sitemap/uncoveredRouteFindings.js'

const baseUrl = 'https://x.test'
const findingAt = (route: string): Finding =>
  toFinding(
    {
      rule: 'palette',
      severity: 'error',
      message: 'm',
      subject: 's',
      identity: 'i',
    },
    { route, viewport: { width: 1440, height: 900 }, colorScheme: 'light' },
  )

describe('the rerun command of a finding', () => {
  it.each([
    '/list?filter[status]=open',
    '/docs/[slug]',
    '/wiki/(draft)',
    '/a*b',
    '/.well-known/x',
  ])('selects its own route alone: %s', (route) => {
    const config = configFromDocument({
      baseUrl,
      routes: ['/', '/axxb', route],
    })
    expect(findingDiagnostic(findingAt(route)).rerun).toBe(
      `codeality-ui check --routes '${route}'`,
    )
    const selected = routesMatching(config, route).routes
    expect(selected.map(({ path }) => path)).toEqual([route])
  })
  it('is a full run for a sitemap group no route renders', () => {
    const { routes } = configFromDocument({ baseUrl, routes: ['/'] })
    const [finding] = uncoveredRouteFindings(
      baseUrl,
      [`${baseUrl}/artists/one`, `${baseUrl}/artists/two`],
      routes,
    )
    expect(finding?.route).toBe('/artists/*')
    expect(finding && findingDiagnostic(finding).rerun).toBe(
      'codeality-ui check',
    )
  })
  it('still selects by glob when no route has that path', () => {
    const config = configFromDocument({ baseUrl, routes: ['/a/b', '/a/c'] })
    expect(routesMatching(config, '/a/*').routes).toHaveLength(2)
    expect(() => routesMatching(config, '/b/*')).toThrow('matches none')
  })
})
