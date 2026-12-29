import { runDrizzleJournalChecks } from '@/adapters/drizzle/journal/runDrizzleJournalChecks.js'
import { runDrizzleLint } from '@/adapters/drizzle/runDrizzleLint.js'
import { runKyselyChecks } from '@/adapters/kysely/runKyselyChecks.js'
import { runPrismaLint } from '@/adapters/prisma/runPrismaLint.js'
import { runSqliteChecks } from '@/adapters/sqlite/runSqliteChecks.js'
import { runSquawkAfter } from '@/adapters/squawk/runSquawkAfter.js'
import type { CheckContext } from '@/check/CheckContext.js'
import { migrationSetOf } from '@/check/migrationSetOf.js'
import { runQueryFileChecks } from '@/check/runQueryFileChecks.js'
import { compareFindings } from '@/model/compareFindings.js'
import type { Finding } from '@/model/Finding.js'
import { runPostgrestRules } from '@/postgrest/runPostgrestRules.js'
import { indexedColumns } from '@/rules/indexedColumns.js'
import { runSqlRules } from '@/rules/runSqlRules.js'

/** Every static adapter the configuration enables, in one sorted list. Errors propagate. */
export const runCheck = ({ root, config, runner }: CheckContext): Finding[] => {
  const findings: Finding[] = []
  const set = migrationSetOf(root, config.supabase)
  if (config.supabase) {
    findings.push(
      ...runSqlRules(set, config.disable),
      ...runSquawkAfter({ root, config, runner }, set),
    )
  }
  if (config.prisma) {
    findings.push(
      ...runPrismaLint(runner, root, config.prisma.schema, config.disable),
    )
  }
  if (config.drizzle)
    findings.push(
      ...runDrizzleLint(runner, root, config.drizzle, config.disable),
      ...runDrizzleJournalChecks(runner, root, config.disable),
    )
  if (config.kysely)
    findings.push(
      ...runKyselyChecks(runner, root, config.kysely, config.disable),
    )
  if (config.sqlite) {
    findings.push(
      ...runSqliteChecks(runner, root, config.sqlite.files, config.disable),
      ...runQueryFileChecks({ root, config, runner }),
    )
  }
  if (config.postgrest) {
    findings.push(
      ...runPostgrestRules(
        root,
        config.postgrest.roots,
        indexedColumns(set),
        config.disable,
      ),
    )
  }
  return findings.sort(compareFindings)
}
