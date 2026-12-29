import { describe, expect, it } from 'vitest'

import { fixtureFindings } from './fixtureFindings.js'

describe('codeality-ui repeated-text', () => {
  it('reports a name shown again as the description, not equal figures or separate records', async () => {
    const findings = await fixtureFindings({
      routes: [
        { path: '/repeated-text.html' },
        { path: '/repeated-text-clean.html' },
      ],
    })
    const repeated = findings.filter(({ rule }) => rule === 'repeated-text')
    expect(repeated.map(({ route }) => route)).toEqual([
      '/repeated-text.html',
      '/repeated-text.html',
    ])
    expect(repeated.map(({ message }) => message).join()).toMatch(
      /Annual support plan.*Quarterly audit report|Quarterly audit report.*Annual support plan/,
    )
  }, 120_000)
})
