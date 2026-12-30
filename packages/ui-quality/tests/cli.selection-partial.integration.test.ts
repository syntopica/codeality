import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { fixtureFindings } from './fixtureFindings.js'
import type { ServedSite } from './ServedSite.js'
import { serveFixtureSite } from './serveFixtureSite.js'

let site: ServedSite
const writes: string[] = []

beforeAll(async () => {
  site = await serveFixtureSite()
  site.server.on('request', ({ method, url }) => {
    if (method !== 'GET') writes.push(`${String(method)} ${String(url)}`)
  })
})

afterAll(() => {
  site.server.close()
})

describe('codeality-ui selection-partial', () => {
  it('names a row a selection action drops in silence, without writing', async () => {
    const findings = await fixtureFindings({
      baseUrl: site.baseUrl,
      enable: ['selection-partial'],
      routes: [
        { path: '/selection-action-silent.html' },
        { path: '/selection-action-said.html' },
        // A body with a bare % is not percent encoded and is read as sent.
        { path: '/selection-action-percent.html' },
        { path: '/selection-action-dialog.html' },
      ],
    })
    const partial = findings.filter(({ rule }) => rule === 'selection-partial')
    expect(partial.map(({ route }) => route)).toEqual([
      '/selection-action-dialog.html',
      '/selection-action-percent.html',
      '/selection-action-silent.html',
    ])
    expect(partial[0]?.message).toContain('2 of 3')
    expect(partial[0]?.message).toContain('ticked row 2')
    expect(writes).toEqual([])
  }, 120_000)
})
