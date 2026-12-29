import { describe, expect, it } from 'vitest'

import { fixtureFindings } from './fixtureFindings.js'

describe('codeality-ui inset stripes', () => {
  it('reports the focused row and leaves rings, frames and thin lines', async () => {
    const findings = await fixtureFindings({
      routes: [{ path: '/inset-stripe.html', focus: '#stripe a' }],
    })
    expect(
      findings
        .filter(({ rule }) => rule === 'side-stripe-accent')
        .map(({ subject }) => subject),
    ).toEqual([expect.stringContaining('#stripe')])
  }, 120_000)
})
