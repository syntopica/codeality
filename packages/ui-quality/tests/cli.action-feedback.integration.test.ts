import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { fixtureFindings } from './fixtureFindings.js'
import type { ServedSite } from './ServedSite.js'
import { serveFixtureSite } from './serveFixtureSite.js'

let site: ServedSite

beforeAll(async () => {
  site = await serveFixtureSite()
})

afterAll(() => {
  site.server.close()
})

const feedbackFindings = async (...names: string[]) => {
  const findings = await fixtureFindings({
    baseUrl: site.baseUrl,
    routes: names.map((name) => ({ path: `/failure-${name}.html` })),
    enable: ['action-feedback-place', 'action-feedback-vanishes'],
  })
  return findings.filter(({ rule }) => rule.startsWith('action-feedback-'))
}

describe('codeality-ui action-feedback', () => {
  it('names the odd screen with both places, and a message that leaves', async () => {
    const findings = await feedbackFindings('toast', 'banner', 'fleeting')
    const rules = findings.map(({ rule, route }) => `${rule} ${route}`)
    expect(rules.toSorted()).toEqual([
      'action-feedback-place /failure-banner.html',
      'action-feedback-vanishes /failure-fleeting.html',
    ])
    const place = findings.find(({ rule }) => rule === 'action-feedback-place')
    expect(place?.message).toContain('a toast')
    expect(place?.message).toContain('a banner on /failure-banner.html')
  }, 120_000)

  it('leaves one shared place clean', async () => {
    expect(await feedbackFindings('toast', 'toast-again')).toEqual([])
  }, 120_000)

  it('takes the alert for the message where no word says it failed', async () => {
    expect(await feedbackFindings('toast', 'foreign')).toEqual([])
  }, 120_000)
})
