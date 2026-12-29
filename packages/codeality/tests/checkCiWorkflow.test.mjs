import { describe, expect, it } from 'vitest'

import { checkCiWorkflow } from '../src/conformance/checkCiWorkflow.mjs'

const ON_PUSH = {
  name: 'ci.yml',
  text: 'on:\n  push:\n    branches: [main]\n',
}

describe('checkCiWorkflow', () => {
  it('passes a workflow that fires on push', () => {
    expect(checkCiWorkflow({ workflows: [ON_PUSH] })).toEqual([])
  })

  it('passes a workflow that fires on pull request', () => {
    const text = 'on:\n  pull_request:\n    branches: [main]\n'
    expect(checkCiWorkflow({ workflows: [{ name: 'ci.yml', text }] })).toEqual(
      [],
    )
  })

  it.each(['on: push', 'on: [push, pull_request]', 'on:\n  - merge_group'])(
    'passes the short form %j',
    (trigger) => {
      const text = `${trigger}\njobs: {}\n`
      expect(
        checkCiWorkflow({ workflows: [{ name: 'ci.yml', text }] }),
      ).toEqual([])
    },
  )

  it('does not read a trigger out of a comment or a file that does not parse', () => {
    for (const text of [
      'on:\n  workflow_dispatch:\n#  push:\n',
      'on:\n  push:\n   - broken: [\n',
    ]) {
      expect(
        checkCiWorkflow({ workflows: [{ name: 'ci.yml', text }] }),
      ).toHaveLength(1)
    }
  })

  // Eight of seventeen adopters, every one with the full gate set installed as
  // scripts and nothing running them.
  it('reports a repository with no workflow at all', () => {
    const [finding] = checkCiWorkflow({ workflows: [] })
    expect(finding.id).toBe('ci-workflow')
    expect(finding.fix).toEqual({ kind: 'write-workflow' })
  })

  // A pipeline nobody triggers is not a gate.
  it('reports a pipeline that only runs manually or on a schedule', () => {
    const text =
      'on:\n  workflow_dispatch:\n  schedule:\n    - cron: "0 3 * * *"\n'
    const [finding] = checkCiWorkflow({
      workflows: [{ name: 'nightly.yml', text }],
    })
    expect(finding.message).toContain('push or pull request')
    // Nothing is written over an existing pipeline; that needs a human.
    expect(finding.fix).toBeUndefined()
  })

  it('accepts the trigger living in any one of several workflows', () => {
    const workflows = [
      { name: 'nightly.yml', text: 'on:\n  schedule:\n' },
      ON_PUSH,
    ]
    expect(checkCiWorkflow({ workflows })).toEqual([])
  })

  it('does not take a `push:` input of a step for a trigger', () => {
    const text =
      'on: workflow_dispatch\njobs:\n  g:\n    steps:\n      - uses: docker/build-push-action@v6\n        with:\n          push: true\n      - run: codeality-py gate\n'
    const [found] = checkCiWorkflow({ workflows: [{ name: 'ci.yml', text }] })
    expect(found.message).toMatch(/no workflow runs on push/)
  })
})
