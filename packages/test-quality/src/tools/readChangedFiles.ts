import { join } from 'node:path'

import type { ChangedFile } from '@/model/ChangedFile.js'
import { gitOutput as git } from '@/tools/gitOutput.js'
import { trackedChanges } from '@/tools/trackedChanges.js'
import { ConfigError } from '@syntopica/gate-kit/ConfigError'

/**
 * Every file that differs from `base` in the working tree: committed since
 * it, staged, unstaged and untracked-but-not-ignored. Renames count as a
 * deletion plus an addition, so both sides are seen. A `package.json` that
 * only gains `exports` entries is left out. With `staged`, only what the index
 * holds against HEAD, so a commit is not judged by edits it leaves out.
 */
export const readChangedFiles = (
  root: string,
  base: string,
  staged = false,
): ChangedFile[] => {
  let top: string
  try {
    top = git(root, ['rev-parse', '--show-toplevel']).trim()
  } catch {
    throw new ConfigError(`${root} is not inside a git repository`)
  }
  const changed = trackedChanges(top, base, staged)
  if (staged) return changed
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
