import { posix } from 'node:path'

import type { SupabaseConfig } from '@/config/SupabaseConfig.js'
import type { MigrationFile } from '@/sql/MigrationFile.js'
import { readMigrationSet } from '@/sql/readMigrationSet.js'

// squawk reports a normalised path. With `supabase/migrations/` or `./` in the
// configuration its findings matched no file of the set, lost their statement,
// and shared one fingerprint per rule.
/** The configured migrations, each under the path squawk reports, however the directory is spelled. */
export const migrationSetOf = (
  root: string,
  supabase: SupabaseConfig | undefined,
): MigrationFile[] =>
  supabase === undefined
    ? []
    : readMigrationSet(root, supabase.migrations).map((file) => ({
        ...file,
        path: posix.normalize(file.path),
      }))
