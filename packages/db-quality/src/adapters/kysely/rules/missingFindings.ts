import { KYSELY_HASH_FILENAME } from '@/adapters/kysely/KYSELY_HASH_FILENAME.js'
import { kyselyFinding } from '@/adapters/kysely/kyselyFinding.js'
import type { KyselyHashFile } from '@/adapters/kysely/KyselyHashFile.js'
import type { LocatedMigration } from '@/adapters/kysely/LocatedMigration.js'
import { migrationLine } from '@/adapters/kysely/migrationLine.js'
import { missingMigrations } from '@/adapters/kysely/missingMigrations.js'
import type { DisableEntry } from '@/config/DisableEntry.js'
import type { Finding } from '@/model/Finding.js'

/** BDB320/migration-missing: a released migration that was deleted or renamed. */
export const missingFindings = (
  root: string,
  migrations: LocatedMigration[],
  hashFile: KyselyHashFile | undefined,
  disabled: DisableEntry[],
): Finding[] =>
  missingMigrations(hashFile, migrations).flatMap((name) =>
    kyselyFinding(
      {
        rule: 'migration-missing',
        severity: 'error',
        migration: {
          name,
          path: KYSELY_HASH_FILENAME,
          line: migrationLine(root, KYSELY_HASH_FILENAME, `"${name}"`),
        },
        message: `released migration "${name}" was deleted or renamed: Kysely's migrator refuses to run on a database that already ran it; restore it, or accept it with "baseline update --accept-edit ${name}"`,
        context: 'missing',
      },
      disabled,
    ),
  )
