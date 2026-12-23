import { describe, expect, it } from 'vitest'

import { fixtureFindings } from './fixtureFindings.js'

const BROKEN = '/layout-fit.html'
const CLEAN = '/layout-fit-clean.html'
const EXPECTED = ['icon-text-gap', 'see-through-layer', 'text-clipped']

describe('codeality-ui layout that does not fit', () => {
  it('reports every defect on the broken page and none on its twin', async () => {
    const findings = await fixtureFindings({
      routes: [BROKEN, CLEAN],
      colorSchemes: ['light'],
    })
    const on = (route: string) =>
      findings
        .filter(
          (finding) =>
            finding.route === route && EXPECTED.includes(finding.rule),
        )
        .toSorted((a, b) => a.rule.localeCompare(b.rule))
    expect(on(BROKEN).map(({ rule }) => rule)).toEqual(EXPECTED)
    expect(on(BROKEN)[2]?.message).toContain(
      '9px high and cuts the 13px line "Preview of the message"',
    )
    expect(on(CLEAN)).toEqual([])
  }, 120_000)
})
