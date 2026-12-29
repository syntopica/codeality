import { describe, expect, it } from 'vitest'

import { fixtureFindings } from './fixtureFindings.js'
import { serveFixtureSite } from './serveFixtureSite.js'

describe('codeality-ui premature-empty-state', () => {
  it('reports an empty message or a blank panel painted before the data, and no other screen', async () => {
    const { server, baseUrl } = await serveFixtureSite()
    try {
      const findings = await fixtureFindings({
        baseUrl,
        routes: [
          { path: '/early-empty.html' },
          { path: '/early-blank.html' },
          { path: '/early-skeleton.html' },
          { path: '/truly-empty.html' },
        ],
      })
      const early = findings.filter(
        ({ rule }) => rule === 'premature-empty-state',
      )
      expect(early.map(({ route }) => route).sort()).toEqual([
        '/early-blank.html',
        '/early-empty.html',
      ])
    } finally {
      server.close()
    }
  }, 120_000)
})
