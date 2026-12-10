import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { isDeepStrictEqual } from 'node:util'

import { gitOutput as git } from '@/tools/gitOutput.js'
import { withoutExports } from '@/tools/withoutExports.js'

/**
 * Whether a `package.json` differs from `base` in its `exports` map alone:
 * the modules it exports are in the diff themselves and are traced through
 * the graph, so the manifest cannot reach a test they do not. False when
 * either side is missing or is not JSON.
 */
export const changesOnlyExports = (
  top: string,
  base: string,
  path: string,
): boolean => {
  try {
    const before: unknown = JSON.parse(git(top, ['show', `${base}:${path}`]))
    const after: unknown = JSON.parse(readFileSync(join(top, path), 'utf8'))
    return isDeepStrictEqual(withoutExports(before), withoutExports(after))
  } catch {
    return false
  }
}
