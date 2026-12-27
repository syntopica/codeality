import { describe, expect, it } from 'vitest'

import { fixtureFindings } from './fixtureFindings.js'

const click = ['text=New event', 'text=Add guests']

describe('codeality-ui nested-modal', () => {
  it('reports a dialog over a dialog, once, and accepts a question over one', async () => {
    const findings = await fixtureFindings({
      routes: [
        { path: '/nested-modal.html', click },
        { path: '/nested-modal-clean.html', click },
      ],
    })
    expect(findings.map(({ route, rule }) => [route, rule])).toEqual([
      ['/nested-modal.html', 'nested-modal'],
    ])
  }, 120_000)
})
