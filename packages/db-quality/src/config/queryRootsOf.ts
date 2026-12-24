import { join } from 'node:path'

import { holdsLintedSource } from '@/config/holdsLintedSource.js'
import { isDirectory } from '@/config/isDirectory.js'

// ESLint stops with an error on a folder that holds nothing it lints, so a
// `db/` of plain SQL would keep the rules from running on every other root.
/** The usual source folders of the project that hold a file the Drizzle and Kysely query rules lint. */
export const queryRootsOf = (root: string): string[] =>
  ['src', 'server', 'app', 'lib', 'db'].filter((name) => {
    const path = join(root, name)
    return isDirectory(path) && holdsLintedSource(path)
  })
