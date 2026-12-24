import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { isDeepStrictEqual } from 'node:util'

import { addsExportsOnly } from '@/tools/addsExportsOnly.js'
import { gitOutput as git } from '@/tools/gitOutput.js'
import { manifestExports } from '@/tools/manifestExports.js'
import { withoutExports } from '@/tools/withoutExports.js'

/**
 * Whether a `package.json` differs from `base` only by new `exports` entries.
 * Nothing resolved through them before, so no test can depend on the change.
 * A removed or repointed entry gives its importers another module, or none.
 * False when either side is missing or is not JSON. `staged` compares the
 * manifest in the index, which the working copy may already have left behind.
 */
export const onlyAddsExports = (
  top: string,
  base: string,
  path: string,
  staged: boolean,
): boolean => {
  try {
    const before: unknown = JSON.parse(git(top, ['show', `${base}:${path}`]))
    const after: unknown = JSON.parse(
      staged
        ? git(top, ['show', `:0:${path}`], true)
        : readFileSync(join(top, path), 'utf8'),
    )
    return (
      isDeepStrictEqual(withoutExports(before), withoutExports(after)) &&
      addsExportsOnly(manifestExports(before), manifestExports(after))
    )
  } catch {
    return false
  }
}
