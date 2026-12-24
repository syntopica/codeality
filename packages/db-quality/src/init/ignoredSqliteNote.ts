import { findSqliteFiles } from '@/config/findSqliteFiles.js'
import { gitIgnoredPaths } from '@/config/gitIgnoredPaths.js'

/** What init says about the SQLite files it left out because no other checkout has them. */
export const ignoredSqliteNote = (root: string): string => {
  const ignored = [...gitIgnoredPaths(root, findSqliteFiles(root))]
  return ignored.length === 0
    ? ''
    : `; sqlite.files leaves out what git ignores: ${ignored.join(', ')}`
}
