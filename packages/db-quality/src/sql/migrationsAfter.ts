import type { MigrationFile } from '@/sql/MigrationFile.js'
import { migrationVersion } from '@/sql/migrationVersion.js'

/** The files whose version is strictly greater than `version`; all of them when it is unset. A file with no version stays in. */
export const migrationsAfter = (
  set: MigrationFile[],
  version: string | undefined,
): MigrationFile[] =>
  version === undefined
    ? set
    : set.filter((file) => {
        const own = migrationVersion(file.path)
        return own === undefined || BigInt(own) > BigInt(version)
      })
