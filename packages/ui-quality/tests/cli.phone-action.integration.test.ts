import { describe, expect, it } from 'vitest'

import { fixtureFindings } from './fixtureFindings.js'

describe('codeality-ui phone-action-missing', () => {
  it('names an action the phone layout drops, not one it moves into a menu', async () => {
    const findings = await fixtureFindings({
      routes: [
        { path: '/phone-action-dropped.html' },
        { path: '/phone-action-in-menu.html' },
      ],
      viewports: [
        { width: 1440, height: 900 },
        { width: 390, height: 844, mobile: true },
      ],
      enable: ['phone-action-missing'],
    })
    const missing = findings.filter(
      ({ rule }) => rule === 'phone-action-missing',
    )
    expect(missing.map(({ route }) => route)).toEqual([
      '/phone-action-dropped.html',
    ])
    expect(missing[0]?.message).toContain('"Export selected"')
  }, 120_000)
})
