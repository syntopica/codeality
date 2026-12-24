import { rmSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { readChangedFiles } from '@/tools/readChangedFiles.js'
import { stagedRepository } from '@tests/stagedRepository.js'

const MANIFEST = 'package.json'
const repositories: ReturnType<typeof stagedRepository>[] = []

const repositoryWith = (files: Record<string, string>) => {
  const repository = stagedRepository(files)
  repositories.push(repository)
  return repository
}

const manifest = (exports: object, version = '1.0.0'): string =>
  JSON.stringify({ name: 'core', version, exports })

afterEach(() => {
  vi.unstubAllEnvs()
  for (const repository of repositories.splice(0)) repository.remove()
})

describe('readChangedFiles with staged', () => {
  it('leaves out unstaged and untracked changes, and keeps staged deletions', () => {
    const { root, git, write } = repositoryWith({
      'a.ts': 'export {}\n',
      'b.ts': 'export {}\n',
      'notes.txt': 'one\n',
    })
    rmSync(join(root, 'a.ts'))
    write('new.ts', 'export {}\n')
    write('notes.txt', 'two\n')
    git('add', 'notes.txt')
    git('rm', '-q', 'b.ts')

    expect(readChangedFiles(root, 'HEAD', true)).toEqual([
      { path: join(root, 'b.ts'), deleted: true },
      { path: join(root, 'notes.txt'), deleted: false },
    ])
    expect(readChangedFiles(root, 'HEAD')).toContainEqual({
      path: join(root, 'a.ts'),
      deleted: true,
    })
  })

  it('compares the staged manifest, not the working copy', () => {
    const { root, git, write } = repositoryWith({
      [MANIFEST]: manifest({ './a': './a.ts' }),
    })
    const added = manifest({ './a': './a.ts', './b': './b.ts' })
    const bumped = manifest({ './a': './a.ts' }, '2.0.0')

    write(MANIFEST, bumped)
    git('add', MANIFEST)
    write(MANIFEST, added)
    expect(readChangedFiles(root, 'HEAD', true)).toEqual([
      { path: join(root, MANIFEST), deleted: false },
    ])

    git('add', MANIFEST)
    write(MANIFEST, bumped)
    expect(readChangedFiles(root, 'HEAD', true)).toEqual([])
  })

  it('reads the index the hook names', () => {
    const { root, git, write } = repositoryWith({
      'web/package.json': manifest({ './a': './a.ts' }),
      'web/a.ts': 'export {}\n',
    })
    git('read-tree', '--index-output=.git/hook-index', 'HEAD')
    git('rm', '-q', '--cached', 'web/a.ts')
    write('web/package.json', manifest({ './a': './a.ts' }, '2.0.0'))
    git('add', 'web/package.json')
    // Relative, as git sets it in the main worktree: it counts from the top.
    vi.stubEnv('GIT_INDEX_FILE', '.git/hook-index')

    expect(readChangedFiles(join(root, 'web'), 'HEAD', true)).toEqual([])
    vi.unstubAllEnvs()
    expect(readChangedFiles(join(root, 'web'), 'HEAD', true)).toHaveLength(2)
  })

  it('reads the index before the first commit', () => {
    const { root, git, write } = repositoryWith({})
    write('a.ts', 'export {}\n')
    git('add', 'a.ts')
    expect(readChangedFiles(root, 'HEAD', true)).toEqual([
      { path: join(root, 'a.ts'), deleted: false },
    ])
  })
})
