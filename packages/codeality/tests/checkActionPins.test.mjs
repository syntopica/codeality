import { describe, expect, it } from 'vitest'

import { checkActionPins } from '../src/conformance/checkActionPins.mjs'

/** A whole workflow with these steps: only steps and jobs hold actions. */
const workflow = (steps) =>
  `jobs:\n  build:\n    steps:\n${steps
    .map((step) => `      - uses: ${step}\n`)
    .join('')}`

describe('checkActionPins', () => {
  it('passes a workflow whose actions are pinned to commits', () => {
    const text = workflow([
      'actions/checkout@d23441a48e516b6c34aea4fa41551a30e30af803 # v6',
      'pnpm/action-setup@0977fd99725f1db4007ccb2928dbb4e90d06cc86 # v6',
    ])
    expect(checkActionPins({ workflows: [{ name: 'ci.yml', text }] })).toEqual(
      [],
    )
  })

  it('reports a tag-pinned action and says how to resolve it', () => {
    const text = workflow(['actions/checkout@v6'])
    const [finding] = checkActionPins({ workflows: [{ name: 'ci.yml', text }] })
    expect(finding.id).toBe('action-pin:actions/checkout@v6')
    expect(finding.detail).toContain('git/ref/tags/v6')
  })

  it('skips local and container actions, which have no tag to move', () => {
    const text = workflow(['./.github/actions/setup', 'docker://alpine:3.20'])
    expect(checkActionPins({ workflows: [{ name: 'ci.yml', text }] })).toEqual(
      [],
    )
  })

  it('reports each action once, listing every workflow it appears in', () => {
    const workflows = [
      { name: 'ci.yml', text: workflow(['actions/checkout@v4']) },
      { name: 'release.yml', text: workflow(['actions/checkout@v4']) },
    ]
    const findings = checkActionPins({ workflows })
    expect(findings).toHaveLength(1)
    expect(findings[0].detail).toContain('ci.yml, release.yml')
  })
})
