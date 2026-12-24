import { firstRefusedParameter } from '@/adapters/kysely/firstRefusedParameter.js'
import { inlinedSqliteStatement } from '@/adapters/kysely/inlinedSqliteStatement.js'
import { kyselyFinding } from '@/adapters/kysely/kyselyFinding.js'
import type { LocatedMigration } from '@/adapters/kysely/LocatedMigration.js'
import { sqliteFailure } from '@/adapters/kysely/sqliteFailure.js'
import type { DisableEntry } from '@/config/DisableEntry.js'
import type { Finding } from '@/model/Finding.js'
import type { CommandRunner } from '@/tools/CommandRunner.js'

// One transaction per migration, as Kysely's migrator runs it on SQLite: a
// statement SQLite refuses leaves the database as it was before the
// migration, and the next one is still applied. A parameter the driver refuses
// stops the migration at that statement in the same way.
/** BDB320/migration-fails-on-sqlite when SQLite, or its driver, refuses the migration's compiled up. */
export const applyOnSqlite = (
  runner: CommandRunner,
  directory: string,
  migration: LocatedMigration,
  disabled: DisableEntry[],
): Finding[] => {
  const compilation = migration.dialects.sqlite
  if (!compilation || compilation.error !== undefined) return []
  if (compilation.up.length === 0) return []
  const refused = firstRefusedParameter(compilation.up)
  const reason =
    sqliteFailure(runner, directory, [
      'begin',
      ...compilation.up
        .slice(0, refused?.statement)
        .map(inlinedSqliteStatement),
      refused ? 'rollback' : 'commit',
    ]) ?? refused?.reason
  if (reason === undefined) return []
  return kyselyFinding(
    {
      rule: 'migration-fails-on-sqlite',
      severity: 'error',
      migration,
      message: `migration fails on SQLite: ${reason}`,
      context: `sqlite|${reason}`,
    },
    disabled,
  )
}
