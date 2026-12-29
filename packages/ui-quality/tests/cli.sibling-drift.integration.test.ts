import { describe, expect, it } from 'vitest'

import { fixtureFindings } from './fixtureFindings.js'

const paths = (...names: string[]): string[] =>
  names.map((name) => `/sibling-${name}.html`)

describe('codeality-ui sibling-drift', () => {
  it('reports one finding per difference and none for identical siblings', async () => {
    const all = paths('invoices', 'estimates', 'notes', 'orders')
    const findings = await fixtureFindings({
      routes: all.map((path) => ({ path })),
      siblings: [paths('invoices', 'estimates'), all],
    })
    const drift = findings
      .filter(({ rule }) => rule === 'sibling-drift')
      .map(({ route, subject }) => `${route} ${subject}`)
      .toSorted()
    expect(drift).toEqual([
      '/sibling-notes.html checkboxes',
      '/sibling-orders.html toolbar',
    ])
  }, 120_000)
})
