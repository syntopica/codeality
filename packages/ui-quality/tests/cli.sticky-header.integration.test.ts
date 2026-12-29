import { describe, expect, it } from 'vitest'

import { fixtureFindings } from './fixtureFindings.js'

const BROKEN = [
  '/sticky-wrapped.html',
  '/sticky-pinned-column.html',
  '/sticky-first-cell.html',
  '/sticky-body-overflow.html',
]

describe('codeality-ui sticky-table-header', () => {
  it('reports headers that scroll away and accepts one in a scrolling box', async () => {
    const findings = await fixtureFindings({
      routes: [...BROKEN, '/sticky-scrolling.html', '/tables-clean.html'],
    })
    expect(
      findings
        .filter((finding) => finding.rule === 'sticky-table-header')
        .map((finding) => finding.route)
        .toSorted(),
    ).toEqual(BROKEN.toSorted())
  }, 120_000)
})
