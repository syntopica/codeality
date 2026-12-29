import { describe, expect, it } from 'vitest'

import { fixtureFindings } from './fixtureFindings.js'

describe('codeality-ui selection states', () => {
  it('measures a list again with one row and several ticked', async () => {
    const findings = await fixtureFindings({
      routes: ['/selection-bar.html', '/selection-bar-fits.html'],
    })
    const overflow = findings.filter(
      ({ rule }) => rule === 'horizontal-overflow',
    )
    expect(overflow.map(({ route }) => route)).toEqual(['/selection-bar.html'])
    expect(overflow[0]?.screens).toEqual([
      '1440x900 light ticked 1 row',
      '1440x900 light ticked 3 rows',
    ])
    expect(findings.filter(({ rule }) => rule === 'capture-failed')).toEqual([])
  }, 120_000)
})
