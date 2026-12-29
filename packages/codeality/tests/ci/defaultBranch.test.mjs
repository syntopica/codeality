import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'
import { parse as parseYaml } from 'yaml'

import { ciTriggerCheck } from '../../src/checks/ci/ciTriggerCheck.mjs'
import { admitsBranch } from '../../src/ci/admitsBranch.mjs'
import { parseWorkflow } from '../../src/ci/parseWorkflow.mjs'
import { traceWorkflows } from '../../src/ci/traceWorkflows.mjs'
import { defaultBranch } from '../../src/git/defaultBranch.mjs'
import { ciWorkflow } from '../../src/scaffold/ciWorkflow.mjs'
import { writeCiWorkflow } from '../../src/scaffold/writeCiWorkflow.mjs'
import { writeTree } from '../npm/writeTree.mjs'

const trace = (text, branch) =>
  traceWorkflows([parseWorkflow({ name: 'ci.yml', text })], [], branch)
const git = (root, ...args) => execFileSync('git', args, { cwd: root })

describe('the default branch in CI', () => {
  it('writes it into a new workflow', async () => {
    const root = await writeTree({ 'package.json': {} })
    git(root, 'init', '-q', '-b', 'master')
    await writeCiWorkflow(root, { hasBuild: false })
    const text = await readFile(join(root, '.github/workflows/ci.yml'), 'utf8')
    expect(text.match(/branches: \[master\]/g)).toHaveLength(2)
  })

  it('writes main from a feature branch when origin records no default', async () => {
    const root = await writeTree({})
    git(root, 'init', '-q', '-b', 'feature/x')
    expect(await defaultBranch(root)).toBe('main')
  })

  it.each(["it's", 'true', 'a,b'])(
    'writes the branch %s as a string',
    (branch) => {
      const { on } = parseYaml(ciWorkflow({ branch }))
      expect(on.push.branches).toEqual([branch])
    },
  )

  it('prefers origin/HEAD to the checked-out branch', async () => {
    const root = await writeTree({})
    git(root, 'init', '-q', '-b', 'feature')
    git(
      root,
      'symbolic-ref',
      'refs/remotes/origin/HEAD',
      'refs/remotes/origin/develop',
    )
    expect(await defaultBranch(root)).toBe('develop')
  })

  it('reports filters that leave it out', () => {
    const text = 'on:\n  push:\n    branches: [main]\njobs: {}\n'
    const [finding] = ciTriggerCheck.inspect({ ci: trace(text, 'master') })
    expect(finding.actual).toContain('leave out master')
    expect(ciTriggerCheck.inspect({ ci: trace(text, 'main') })).toEqual([])
    expect(ciTriggerCheck.inspect({ ci: trace(text, null) })).toEqual([])
    const open = `${text.replace('jobs', '  pull_request:\njobs')}`
    expect(ciTriggerCheck.inspect({ ci: trace(open, 'master') })).toEqual([])
  })

  it('reads GitHub branch patterns', () => {
    expect(admitsBranch({ branches: ['release/**'] }, 'release/a/b')).toBe(true)
    expect(admitsBranch({ branches: ['*'] }, 'release/a')).toBe(false)
    expect(admitsBranch({ branches: ['**', '!main'] }, 'main')).toBe(false)
    expect(admitsBranch({ 'branches-ignore': ['main'] }, 'main')).toBe(false)
    expect(admitsBranch(null, 'main')).toBe(true)
    expect(admitsBranch({ tags: ['v*'] }, 'main')).toBe(false)
    expect(admitsBranch({ tags: ['v*'], branches: ['main'] }, 'main')).toBe(
      true,
    )
  })
})
