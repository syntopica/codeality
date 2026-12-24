import { configSection } from '@/config/configSection.js'
import type { KyselyConfig } from '@/config/KyselyConfig.js'
import { kyselyDatabaseTypeFieldsOf } from '@/config/kyselyDatabaseTypeFieldsOf.js'
import { kyselyMigrationsSectionFrom } from '@/config/kyselyMigrationsSectionFrom.js'
import { kyselyRequiredFieldsOf } from '@/config/kyselyRequiredFieldsOf.js'
import { rejectUnknownKeys } from '@syntopica/gate-kit/rejectUnknownKeys'

export const kyselySectionFrom = (
  kysely: Record<string, unknown>,
): KyselyConfig => {
  rejectUnknownKeys(
    kysely,
    [
      'roots',
      'objectNames',
      'migrations',
      'databaseType',
      'databaseTypeIgnores',
      'camelCase',
    ],
    'kysely',
  )
  const { roots, objectNames } = kyselyRequiredFieldsOf(kysely)
  const { databaseType, databaseTypeIgnores, camelCase } =
    kyselyDatabaseTypeFieldsOf(kysely)
  const migrations = configSection(kysely, 'migrations')
  return {
    roots,
    objectNames,
    ...(migrations
      ? { migrations: kyselyMigrationsSectionFrom(migrations) }
      : {}),
    ...(databaseType === undefined ? {} : { databaseType }),
    ...(databaseTypeIgnores === undefined ? {} : { databaseTypeIgnores }),
    ...(camelCase === undefined ? {} : { camelCase }),
  }
}
