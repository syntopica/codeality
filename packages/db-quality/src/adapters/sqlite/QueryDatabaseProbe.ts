import type { DatabaseNames } from '@/adapters/sqlite/DatabaseNames.js'

/** The query database's tables and views, or why it could not be read. */
export type QueryDatabaseProbe =
  ({ path: string } & DatabaseNames) | { path: string; unavailable: string }
