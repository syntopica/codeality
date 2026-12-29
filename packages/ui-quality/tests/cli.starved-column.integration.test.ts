import { describe, expect, it } from 'vitest'

import { fixtureFindings } from './fixtureFindings.js'

describe('codeality-ui starved-column', () => {
  it('names the cut column and the one with room, and no other table', async () => {
    const findings = await fixtureFindings({
      routes: [
        '/starved-column.html',
        '/starved-column-tight.html',
        '/starved-column-whole.html',
        '/starved-column-tfoot.html',
        '/starved-column-colspan.html',
      ],
    })
    const starved = findings.filter(({ rule }) => rule === 'starved-column')
    expect(starved.map(({ route }) => route)).toEqual(['/starved-column.html'])
    expect(starved[0]?.message).toMatch(
      /column "Customer" is cut \d+px short while column "Status" leaves \d+px/,
    )
  }, 120_000)
})
