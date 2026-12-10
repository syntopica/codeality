import { basename, join } from 'node:path'

import type { ChangedFile } from '@/model/ChangedFile.js'
import { changesOnlyExports } from '@/tools/changesOnlyExports.js'
import { gitOutput as git } from '@/tools/gitOutput.js'
import { ConfigError } from '@syntopica/gate-kit/ConfigError'

/**
 * Every file that differs from `base` in the working tree: committed since
 * it, staged, unstaged and untracked-but-not-ignored. Renames count as a
 * deletion plus an addition, so both sides are seen. A `package.json` whose
 * only change is its `exports` map is left out.
 */
export const readChangedFiles = (root: string, base: string): ChangedFile[] => {
  let top: string
  try {
    top = git(root, ['rev-parse', '--show-toplevel']).trim()
  } catch {
    throw new ConfigError(`${root} is not inside a git repository`)
  }
  let diff: string
  try {
    diff = git(top, ['diff', '--name-status', '--no-renames', '-z', base])
  } catch {
    throw new ConfigError(`git cannot diff against ${base}`)
  }
  const fields = diff.split('\0').filter((field) => field !== '')
  const changed: ChangedFile[] = []
  for (let index = 0; index + 1 < fields.length; index += 2) {
    const path = fields[index + 1] ?? ''
    if (
      fields[index] === 'M' &&
      basename(path) === 'package.json' &&
      changesOnlyExports(top, base, path)
    )
      continue
    changed.push({
      path: join(top, path),
      deleted: fields[index] === 'D',
    })
  }
  const untracked = git(top, [
    'ls-files',
    '--others',
    '--exclude-standard',
    '-z',
  ])
  for (const path of untracked.split('\0').filter((field) => field !== '')) {
    changed.push({ path: join(top, path), deleted: false })
  }
  return changed
}
