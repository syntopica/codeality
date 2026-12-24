import { basename, join } from 'node:path'

import type { ChangedFile } from '@/model/ChangedFile.js'
import { gitOutput as git } from '@/tools/gitOutput.js'
import { onlyAddsExports } from '@/tools/onlyAddsExports.js'
import { ConfigError } from '@syntopica/gate-kit/ConfigError'

/**
 * The tracked files under `top` that differ from `base`, or with `staged` those
 * the index holds against HEAD, without a `package.json` that only gains
 * `exports` entries.
 */
export const trackedChanges = (
  top: string,
  base: string,
  staged: boolean,
): ChangedFile[] => {
  // Without a revision `--cached` also works before the first commit. The `--`
  // keeps a revision from being read as a folder of the same name.
  const compared = staged ? '--cached' : base
  let diff: string
  try {
    diff = git(
      top,
      ['diff', '--name-status', '--no-renames', '-z', compared, '--'],
      staged,
    )
  } catch {
    throw new ConfigError(
      staged ? 'git cannot read the index' : `git cannot diff against ${base}`,
    )
  }
  const fields = diff.split('\0').filter((field) => field !== '')
  const changed: ChangedFile[] = []
  for (let index = 0; index + 1 < fields.length; index += 2) {
    const path = fields[index + 1] ?? ''
    if (
      fields[index] === 'M' &&
      basename(path) === 'package.json' &&
      onlyAddsExports(top, base, path, staged)
    )
      continue
    changed.push({ path: join(top, path), deleted: fields[index] === 'D' })
  }
  return changed
}
