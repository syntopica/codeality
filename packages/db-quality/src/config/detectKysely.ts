import { inferredKyselyDialects } from '@/config/inferredKyselyDialects.js'
import type { KyselyConfig } from '@/config/KyselyConfig.js'
import { kyselyMigrationModules } from '@/config/kyselyMigrationModules.js'
import { manifestDependencies } from '@/config/manifestDependencies.js'
import { queryRootsOf } from '@/config/queryRootsOf.js'

// A migrations module is proposed only when exactly one candidate exists:
// two would be a guess, and `init` says so instead (kyselyMigrationsNote).
/** The `kysely` section init proposes, or undefined when kysely is not a dependency. */
export const detectKysely = (root: string): KyselyConfig | undefined => {
  if (!('kysely' in manifestDependencies(root))) return undefined
  const roots = queryRootsOf(root)
  const modules = kyselyMigrationModules(root, roots)
  const module = modules.length === 1 ? modules[0] : undefined
  const dialects = inferredKyselyDialects(root)
  return {
    roots,
    objectNames: ['db', 'trx'],
    ...(module === undefined
      ? {}
      : {
          migrations: {
            module,
            // A file is named after what it exports (`migrationList.ts`
            // exports `migrationList`); an index exports the default name.
            export: module.endsWith('/migrationList.ts')
              ? 'migrationList'
              : 'migrations',
            // Written out, so the dialects the checks run on are visible and
            // reviewable rather than re-inferred from the drivers each run.
            ...(dialects.length === 0 ? {} : { dialects }),
            moneyColumns: false,
          },
        }),
  }
}
