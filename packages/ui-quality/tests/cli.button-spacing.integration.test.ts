import { describe, expect, it } from 'vitest'

import { fixtureFindings } from './fixtureFindings.js'

describe('codeality-ui button-spacing', () => {
  it('measures separate actions on a row and across wraps, excluding tabs and the 8px boundary', async () => {
    const findings = await fixtureFindings({ routes: ['/button-spacing.html'] })
    const spacing = findings.filter(
      (finding) => finding.rule === 'button-spacing',
    )
    expect(spacing).toHaveLength(2)
    expect(spacing.map((finding) => finding.message)).toEqual(
      expect.arrayContaining([
        expect.stringContaining('4px apart'),
        expect.stringContaining('0px apart'),
      ]),
    )
  }, 120_000)
})
