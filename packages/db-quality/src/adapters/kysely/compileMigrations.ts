import type { CompiledMigration } from '@/adapters/kysely/CompiledMigration.js'
import { compileOnDialect } from '@/adapters/kysely/compileOnDialect.js'
import type { DialectCompilation } from '@/adapters/kysely/DialectCompilation.js'
import type { JitiLoader } from '@/adapters/kysely/JitiLoader.js'
import type { KyselyCompileRequest } from '@/adapters/kysely/KyselyCompileRequest.js'
import type { KyselyModule } from '@/adapters/kysely/KyselyModule.js'
import { loadMigrations } from '@/adapters/kysely/loadMigrations.js'

/** Loads the migrations and compiles each on every requested dialect. */
export const compileMigrations = async (
  jiti: JitiLoader,
  kysely: KyselyModule,
  request: KyselyCompileRequest,
): Promise<CompiledMigration[]> => {
  const migrations = await loadMigrations(jiti, request)
  const compiled = new Map<string, DialectCompilation[]>()
  for (const dialect of request.dialects)
    compiled.set(
      dialect,
      await compileOnDialect(
        kysely,
        migrations,
        dialect,
        request.queryResponses,
      ),
    )
  return migrations.map((migration, index) => ({
    name: migration.name,
    path: migration.path,
    hasDown: migration.down !== undefined,
    dialects: Object.fromEntries(
      request.dialects.map((dialect) => [
        dialect,
        compiled.get(dialect)?.[index],
      ]),
    ),
  }))
}
