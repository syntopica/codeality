import type { CompiledMigration } from '@/adapters/kysely/CompiledMigration.js'
import { compileMigrations } from '@/adapters/kysely/compileMigrations.js'
import { forgetProjectModules } from '@/adapters/kysely/forgetProjectModules.js'
import type { JitiLoader } from '@/adapters/kysely/JitiLoader.js'
import type { KyselyCompileRequest } from '@/adapters/kysely/KyselyCompileRequest.js'
import type { KyselyModule } from '@/adapters/kysely/KyselyModule.js'
import { withFreshNativeModules } from '@/adapters/kysely/withFreshNativeModules.js'
import { withShiftedClock } from '@/adapters/kysely/withShiftedClock.js'

/** A second compilation from freshly loaded modules, on another date; none when the project cannot be loaded twice. */
export const compileAgain = async (
  jiti: JitiLoader,
  kysely: KyselyModule,
  request: KyselyCompileRequest,
  loaded: ReadonlySet<string>,
): Promise<CompiledMigration[]> => {
  forgetProjectModules(jiti, loaded)
  try {
    return await withShiftedClock(
      async () =>
        await withFreshNativeModules(
          async () => await compileMigrations(jiti, kysely, request),
        ),
    )
  } catch {
    // The first compilation is the answer; without a second one every value
    // counts as written in the source.
    return []
  }
}
