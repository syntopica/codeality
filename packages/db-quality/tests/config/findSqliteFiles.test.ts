import type * as fs from 'node:fs'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it, vi } from 'vitest'

import { findSqliteFiles } from '@/config/findSqliteFiles.js'

// The tests may run as root, whom no file mode keeps out, so the error of a
// closed folder comes from here: `closed-EACCES` fails with that code.
vi.mock('node:fs', async (importOriginal) => {
  const original = await importOriginal<typeof fs>()
  return {
    ...original,
    readdirSync: (path: string, options: { withFileTypes: true }) => {
      const code = /closed-(\w+)$/.exec(path)?.[1]
      if (code) throw Object.assign(new Error(`${code}: scandir`), { code })
      return original.readdirSync(path, options)
    },
  }
})

const projectWith = (folder: string): string => {
  const root = mkdtempSync(join(tmpdir(), 'dbq-'))
  mkdirSync(join(root, 'docker', folder), { recursive: true })
  writeFileSync(join(root, 'docker/app.db'), '')
  return root
}

describe('findSqliteFiles', () => {
  it.each(['closed-EACCES', 'closed-EPERM', 'closed-ENOENT'])(
    'leaves out a folder it cannot read: %s',
    (folder) => {
      expect(findSqliteFiles(projectWith(folder))).toEqual(['docker/app.db'])
    },
  )
  it('still fails on another error and on an unreadable project folder', () => {
    expect(() => findSqliteFiles(projectWith('closed-EIO'))).toThrow('EIO')
    expect(() =>
      findSqliteFiles(join(projectWith('x'), 'closed-EACCES')),
    ).toThrow('EACCES')
  })
})
