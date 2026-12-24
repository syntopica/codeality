import type { CompiledMigration } from '@/adapters/kysely/CompiledMigration.js'
import type { KyselyHashFile } from '@/adapters/kysely/KyselyHashFile.js'

/** The recorded names that no current migration has: deleted or renamed after release. */
export const missingMigrations = (
  hashFile: KyselyHashFile | undefined,
  migrations: CompiledMigration[],
): string[] =>
  Object.keys(hashFile?.migrations ?? {}).filter(
    (name) => !migrations.some((migration) => migration.name === name),
  )
