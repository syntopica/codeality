import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, realpath } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { discoverRepositories } from '../../src/discovery/discoverRepositories.mjs'
import { gitRepo } from '../gitRepo.mjs'

describe('discoverRepositories', () => {
  it('finds each repository once, skips ignored ones and dependency trees', async () => {
    const root = await realpath(await mkdtemp(join(tmpdir(), 'cq-ws-')))
    const alpha = await gitRepo(join(root, 'alpha'))
    await gitRepo(join(root, 'group/beta'))
    await gitRepo(join(root, 'third-party'))
    await gitRepo(join(root, 'alpha/vendor/nested'))
    await mkdir(join(root, 'alpha/node_modules/dep'), { recursive: true })
    await gitRepo(join(root, 'alpha/node_modules/dep'))
    execFileSync('git', ['worktree', 'add', '-q', join(root, 'alpha-wt')], {
      cwd: alpha,
    })

    const { repos, ignored } = await discoverRepositories(root, {
      ignore: [{ path: 'third-party', reason: 'not ours' }],
    })

    expect(repos.map((repo) => repo.name)).toEqual([
      'alpha',
      'alpha/vendor/nested',
      'group/beta',
    ])
    expect(repos[0]).toEqual({
      name: 'alpha',
      root: alpha,
      commonDir: join(alpha, '.git'),
    })
    expect(ignored).toEqual([{ path: 'third-party', reason: 'not ours' }])
  })

  it('a root that is itself a repository is one repository', async () => {
    const root = await realpath(await mkdtemp(join(tmpdir(), 'cq-ws-')))
    await gitRepo(root)
    const { repos } = await discoverRepositories(root, { ignore: [] })
    expect(repos.map((repo) => repo.name)).toEqual(['.'])
  })
})
