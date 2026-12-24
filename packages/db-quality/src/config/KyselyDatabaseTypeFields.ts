/** The optional databaseType, databaseTypeIgnores and camelCase fields of the kysely config, validated. */
export type KyselyDatabaseTypeFields = {
  databaseType: string | undefined
  databaseTypeIgnores: string[] | undefined
  camelCase: boolean | undefined
}
