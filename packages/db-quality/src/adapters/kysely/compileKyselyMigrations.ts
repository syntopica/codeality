import { join } from 'node:path'

import { createJiti } from 'jiti'

import { compileAgain } from '@/adapters/kysely/compileAgain.js'
import type { CompiledMigration } from '@/adapters/kysely/CompiledMigration.js'
import { compileMigrations } from '@/adapters/kysely/compileMigrations.js'
import type { KyselyCompileRequest } from '@/adapters/kysely/KyselyCompileRequest.js'
import { loadKyselyModule } from '@/adapters/kysely/loadKyselyModule.js'
import { projectTsconfigPaths } from '@/adapters/kysely/projectTsconfigPaths.js'
import { withGeneratedMarked } from '@/adapters/kysely/withGeneratedMarked.js'

// jiti runs the project's TypeScript as written, resolving `kysely` and every
// other import from the project, path aliases from its tsconfig.json included.
// `fsCache: false` keeps it from writing a transpile cache under node_modules:
// `check` never writes.
/** Loads the project's migrations and compiles each on every requested dialect, nothing executed; a second compilation tells the values generated on each run. */
export const compileKyselyMigrations = async (
  request: KyselyCompileRequest,
): Promise<CompiledMigration[]> => {
  const jiti = createJiti(join(request.root, 'codeality-db.json'), {
    fsCache: false,
    interopDefault: false,
    tsconfigPaths: projectTsconfigPaths(request.root),
  })
  const kysely = await loadKyselyModule(jiti, request.root)
  const loaded = new Set(Object.keys(jiti.cache))
  const compiled = await compileMigrations(jiti, kysely, request)
  return withGeneratedMarked(
    compiled,
    await compileAgain(jiti, kysely, request, loaded),
  )
}
