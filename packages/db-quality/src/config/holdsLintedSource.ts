import { readdirSync } from 'node:fs'
import { join } from 'node:path'

import { LINTED_SOURCE_PATTERN } from '@/config/LINTED_SOURCE_PATTERN.js'

/** True when the directory holds, at any depth, a file the query rules lint. */
export const holdsLintedSource = (directory: string): boolean =>
  readdirSync(directory, { withFileTypes: true }).some((entry) =>
    entry.isDirectory()
      ? // The two folders ESLint never enters.
        entry.name !== 'node_modules' &&
        entry.name !== '.git' &&
        holdsLintedSource(join(directory, entry.name))
      : entry.isFile() && LINTED_SOURCE_PATTERN.test(entry.name),
  )
