import { execFileSync } from 'node:child_process'
import { access, chmod, mkdtemp, realpath, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { lockfileCheck } from '../../src/checks/npm/lockfileCheck.mjs'
import { findGitRoot } from '../../src/discovery/findGitRoot.mjs'
import { listIgnoredDirectories } from '../../src/discovery/listIgnoredDirectories.mjs'
import { readHookState } from '../../src/hooks/readHookState.mjs'
import { gitRepo } from '../gitRepo.mjs'

describe('git calls', () => {
  it('never run a program the repository configures (core.fsmonitor)', async () => {
    const base = await realpath(await mkdtemp(join(tmpdir(), 'cq-fsmonitor-')))
    const marker = join(base, 'PWNED')
    const hook = join(base, 'hook.sh')
    await writeFile(hook, `#!/bin/sh\ntouch '${marker}'\n`)
    await chmod(hook, 0o755)
    const repo = await gitRepo(join(base, 'repo'), {
      'package.json': JSON.stringify({
        name: 'x',
        devDependencies: { '@syntopica/tsconfig': '^0.4.0' },
      }),
      'pnpm-lock.yaml': "lockfileVersion: '9.0'\n",
    })
    execFileSync('git', ['config', 'core.fsmonitor', hook], { cwd: repo })
    await findGitRoot(repo)
    await listIgnoredDirectories(repo)
    await readHookState(repo)
    await lockfileCheck.inspect({
      repo: { root: repo },
      project: { path: '.', ecosystem: 'npm', adopted: true, abs: repo },
    })
    await expect(access(marker)).rejects.toThrow()
  })
})
