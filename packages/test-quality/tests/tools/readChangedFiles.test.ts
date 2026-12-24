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
import { stagedRepository } from '@tests/stagedRepository.js'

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

  it('leaves out a package.json that only gains exports entries', () => {
    const root = realpathSync(mkdtempSync(join(tmpdir(), 'changed-files-')))
    roots.push(root)
    const git = (...args: string[]): string =>
      execFileSync(
        'git',
        ['-c', 'user.email=t@t', '-c', 'user.name=t', ...args],
        { cwd: root, encoding: 'utf8' },
      )
    const manifest = (exports: object, version = '1.0.0'): string =>
      `${JSON.stringify({ name: 'core', version, exports }, null, 2)}\n`
    mkdirSync(join(root, 'core'))
    const manifestPath = join(root, 'core', 'package.json')
    writeFileSync(manifestPath, manifest({ './a': './a.ts' }))
    git('init', '-q')
    git('add', '-A')
    git('commit', '-qm', 'init')

    writeFileSync(manifestPath, manifest({ './a': './a.ts', './b': './b.ts' }))
    expect(readChangedFiles(root, 'HEAD')).toEqual([])

    for (const changed of [
      manifest({ './a': './a.ts' }, '1.0.1'),
      manifest({}),
      manifest({ './a': './other.ts', './b': './b.ts' }),
    ]) {
      writeFileSync(manifestPath, changed)
      expect(readChangedFiles(root, 'HEAD')).toEqual([
        { path: manifestPath, deleted: false },
      ])
    }
  })

  it('reads the base as a revision when a folder has the same name', () => {
    const { root, git, write, remove } = stagedRepository({
      'test/a.test.ts': 'export {}\n',
      'src/a.ts': 'export {}\n',
    })
    try {
      write('src/a.ts', 'export const a = 1\n')
      expect(() => readChangedFiles(root, 'test')).toThrow(
        'git cannot diff against test',
      )
      git('branch', 'test')
      const changed = [{ path: join(root, 'src', 'a.ts'), deleted: false }]
      expect(readChangedFiles(root, 'test')).toEqual(changed)
      expect(readChangedFiles(root, 'test...HEAD')).toEqual([])
    } finally {
      remove()
    }
  })
})
