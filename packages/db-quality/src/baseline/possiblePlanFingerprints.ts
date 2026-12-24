import { readQueryFiles } from '@/adapters/sqlite/readQueryFiles.js'
import type { SqliteQueriesConfig } from '@/config/SqliteQueriesConfig.js'
import { fingerprintFinding } from '@/model/fingerprintFinding.js'

// shortcut: the table is a word of the query, so one read only through a view,
// or created in another letter case, is missed; record the code of each entry
// in the baseline if that turns out to matter.
/** Every fingerprint BDB406 could give the query files, computed without the database. */
export const possiblePlanFingerprints = (
  root: string,
  queries: SqliteQueriesConfig,
): Set<string> => {
  const files = readQueryFiles(root, queries.paths, queries.exclude)
  return new Set(
    files.flatMap(({ path, statements }) => {
      const partial = {
        code: 'BDB406',
        severity: 'error' as const,
        path,
        line: 0,
        message: '',
        subject: '',
      }
      const text = statements.map((statement) => statement.text).join('\n')
      const words = new Set(text.match(/[\p{L}_][\p{L}\p{N}_$]*/gu) ?? [])
      return [...words].flatMap((word) =>
        ['table', 'index'].map((kind) =>
          fingerprintFinding(partial, `${word}:${kind}`),
        ),
      )
    }),
  )
}
