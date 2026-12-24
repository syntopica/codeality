import { type Dirent, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'

import { isUnreadable } from '@/config/isUnreadable.js'

/** SQLite files at depth <= 2 under the root, as sorted root-relative paths; a folder that cannot be read is left out. */
export const findSqliteFiles = (root: string): string[] => {
  // Hidden directories hold tool state, never the project's data: a pnpm
  // store keeps an index.db, and .git, .codegraph and friends keep their own.
  const skipped = new Set(['node_modules', 'dist', 'coverage'])
  const found: string[] = []
  const entriesOf = (directory: string, depth: number): Dirent[] => {
    try {
      return readdirSync(directory, { withFileTypes: true })
    } catch (error) {
      // A database container keeps its volume closed to everyone else. The
      // project folder itself has to be readable.
      if (depth > 0 && isUnreadable(error)) return []
      throw error
    }
  }
  const walk = (directory: string, depth: number): void => {
    for (const entry of entriesOf(directory, depth)) {
      if (skipped.has(entry.name) || entry.name.startsWith('.')) continue
      const path = join(directory, entry.name)
      if (entry.isDirectory() && depth < 2) walk(path, depth + 1)
      else if (entry.isFile() && /\.(?:db|sqlite|sqlite3)$/.test(entry.name)) {
        found.push(relative(root, path).replaceAll('\\', '/'))
      }
    }
  }
  walk(root, 0)
  return found.sort()
}
