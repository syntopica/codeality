import { execFileSync } from 'node:child_process'

import { describe, expect, it } from 'vitest'

import { gateCalledCheck } from '../../../src/checks/ci/gateCalledCheck.mjs'
import { projectCtx } from '../projectCtx.mjs'

const reusable = 'on:\n  workflow_call:\njobs: {}\n'
const caller = (on) =>
  `on: ${on}\njobs:\n  gate:\n    uses: ./.github/workflows/codeality.yml\n`
const actual = async (workflows) => {
  const files = Object.fromEntries(
    Object.entries(workflows).map(([name, text]) => [
      `.github/workflows/${name}`,
      text,
    ]),
  )
  const findings = await gateCalledCheck('go').inspect(await projectCtx(files))
  return findings.map((finding) => finding.actual)
}

describe('ci:gate-called', () => {
  it.each([
    ['no codeality.yml', { 'ci.yml': 'on: push\njobs: {}\n' }],
    [
      'a caller on push',
      { 'codeality.yml': reusable, 'ci.yml': caller('push') },
    ],
    ['its own trigger', { 'codeality.yml': 'on: pull_request\njobs: {}\n' }],
  ])('passes with %s', async (_name, workflows) => {
    expect(await actual(workflows)).toEqual([])
  })

  it('reports a gate that nothing, or only a manual workflow, calls', async () => {
    expect(await actual({ 'codeality.yml': reusable })).toHaveLength(1)
    expect(
      await actual({
        'codeality.yml': reusable,
        'ci.yml': caller('workflow_dispatch'),
      }),
    ).toHaveLength(1)
  })

  it('reports a caller that never runs for the default branch', async () => {
    const ctx = await projectCtx({
      '.github/workflows/codeality.yml': reusable,
      '.github/workflows/ci.yml': caller('{ push: { branches: [develop] } }'),
    })
    const git = (...args) => execFileSync('git', args, { cwd: ctx.repo.root })
    git('init', '-q')
    const inspect = () => gateCalledCheck('go').inspect(ctx)
    expect(await inspect()).toEqual([])
    git('symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/main')
    expect(await inspect()).toHaveLength(1)
  })

  it('follows a chain of reusable workflows, only from one that runs', async () => {
    const chain = (on) => ({
      'codeality.yml': reusable,
      'quality.yml': caller('workflow_call'),
      'main.yml': `on: ${on}\njobs:\n  all:\n    uses: ./.github/workflows/quality.yml\n`,
    })
    expect(await actual(chain('push'))).toEqual([])
    expect(await actual(chain('workflow_dispatch'))).toHaveLength(1)
  })
})
