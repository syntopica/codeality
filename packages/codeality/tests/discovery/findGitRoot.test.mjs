import { execFileSync } from 'node:child_process'
import { mkdtemp, realpath } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { findGitRoot } from '../../src/discovery/findGitRoot.mjs'
import { gitRepo } from '../gitRepo.mjs'

describe('findGitRoot', () => {
  it('resolves the top level and the common dir from a subdirectory', async () => {
    const base = await realpath(await mkdtemp(join(tmpdir(), 'cq-root-')))
    const repo = await gitRepo(join(base, 'repo'), { 'src/a.txt': 'a' })
    expect(await findGitRoot(join(repo, 'src'))).toEqual({
      root: repo,
      commonDir: join(repo, '.git'),
    })
  })

  it('gives a linked worktree the main checkout common dir', async () => {
    const base = await realpath(await mkdtemp(join(tmpdir(), 'cq-root-')))
    const repo = await gitRepo(join(base, 'repo'))
    execFileSync('git', ['worktree', 'add', '-q', join(base, 'wt')], {
      cwd: repo,
    })
    expect(await findGitRoot(join(base, 'wt'))).toEqual({
      root: join(base, 'wt'),
      commonDir: join(repo, '.git'),
    })
  })

  it('returns null outside any repository', async () => {
    const base = await realpath(await mkdtemp(join(tmpdir(), 'cq-root-')))
    expect(await findGitRoot(base)).toBeNull()
  })
})
