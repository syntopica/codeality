import { optionalParameterGuard } from '@/adapters/sqlite/optionalParameterGuard.js'
import { readQueryFiles } from '@/adapters/sqlite/readQueryFiles.js'
import type { SqliteQueriesConfig } from '@/config/SqliteQueriesConfig.js'

/** Every fingerprint BDB404 gives the query files before the query plan clears any. */
export const possibleGuardFingerprints = (
  root: string,
  queries: SqliteQueriesConfig,
): Set<string> =>
  new Set(
    optionalParameterGuard
      .run(readQueryFiles(root, queries.paths, queries.exclude))
      .map((finding) => finding.fingerprint),
  )
