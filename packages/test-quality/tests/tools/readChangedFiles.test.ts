import { execFileSync } from 'node:child_process'
import {
  appendFileSync,
  mkdirSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { readChangedFiles } from '@/tools/readChangedFiles.js'

const roots: string[] = []

afterEach(() => {
  vi.unstubAllEnvs()
  for (const root of roots.splice(0))
    rmSync(root, { recursive: true, force: true })
})

describe('readChangedFiles', () => {
  it('sees the whole tree from a worktree subdirectory inside a hook', () => {
    const root = realpathSync(mkdtempSync(join(tmpdir(), 'changed-files-')))
    roots.push(root)
    const main = join(root, 'main')
    const git = (cwd: string, ...args: string[]): string =>
      execFileSync(
        'git',
        ['-c', 'user.email=t@t', '-c', 'user.name=t', ...args],
        {
          cwd,
          encoding: 'utf8',
        },
      )
    mkdirSync(join(main, 'web'), { recursive: true })
    writeFileSync(join(main, 'root.json'), '{}\n')
    writeFileSync(join(main, 'web', 'button.ts'), 'export {}\n')
    git(main, 'init', '-q')
    git(main, 'add', '-A')
    git(main, 'commit', '-qm', 'init')
    const tree = join(root, 'tree')
    git(main, 'worktree', 'add', '-q', '--detach', tree)
    appendFileSync(join(tree, 'web', 'button.ts'), '// changed\n')
    vi.stubEnv('GIT_DIR', git(tree, 'rev-parse', '--absolute-git-dir').trim())

    expect(readChangedFiles(join(tree, 'web'), 'HEAD')).toEqual([
      { path: join(tree, 'web', 'button.ts'), deleted: false },
    ])
  })
})
