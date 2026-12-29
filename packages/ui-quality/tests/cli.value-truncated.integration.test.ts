import { describe, expect, it } from 'vitest'

import { fixtureFindings } from './fixtureFindings.js'

describe('codeality-ui value-truncated', () => {
  it('reports the cut date, amount and number at desktop and phone width', async () => {
    const findings = await fixtureFindings({
      routes: ['/value-truncated.html'],
      viewports: [
        { width: 1440, height: 900 },
        { width: 390, height: 844, mobile: true },
      ],
    })
    const values = findings
      .filter(({ rule }) => rule === 'value-truncated')
      .map(({ message }) => /"(.*)"/.exec(message)?.[1])
    expect([...new Set(values)].toSorted()).toEqual([
      '2026-12-28',
      '900.000,00 €',
      'INV-2026-000123',
    ])
  }, 120_000)
})
