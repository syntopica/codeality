import { runSquawk } from '@/adapters/squawk/runSquawk.js'
import type { CheckContext } from '@/check/CheckContext.js'
import type { Finding } from '@/model/Finding.js'
import type { MigrationFile } from '@/sql/MigrationFile.js'
import { migrationsAfter } from '@/sql/migrationsAfter.js'

/** squawk over the migrations after `supabase.appliedThrough`; not run at all when that leaves none. */
export const runSquawkAfter = (
  { root, config, runner }: CheckContext,
  set: MigrationFile[],
): Finding[] => {
  const appliedThrough = config.supabase?.appliedThrough
  const later = migrationsAfter(set, appliedThrough)
  if (appliedThrough !== undefined && later.length === 0) return []
  return runSquawk(runner, root, later, config.disable)
}
