import { describe, expect, it } from 'vitest'

import { fixtureFindings } from './fixtureFindings.js'

describe('codeality-ui headline-figure-blank', () => {
  it('reports a panel blank on most records once, and not one blank on one', async () => {
    const findings = await fixtureFindings({
      routes: [
        {
          path: '/record-alder.html',
          samples: ['/record-birch.html', '/record-cedar.html'],
        },
      ],
    })
    const blank = findings
      .filter(({ rule }) => rule === 'headline-figure-blank')
      .map(({ subject }) => subject)
    expect(blank.toSorted()).toEqual(['Balance', 'Open orders'])
  }, 120_000)
})
