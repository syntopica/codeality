import type { SqliteBinding } from '@/adapters/kysely/SqliteBinding.js'

/** One compiled query as a capturing driver saw it, parameters made JSON-safe; `generated` holds the indexes of those with a new value on every run, `bindings` by index what SQLite is given for those JSON cannot carry. */
export type KyselyStatement = {
  sql: string
  parameters: unknown[]
  generated?: number[]
  bindings?: Record<number, SqliteBinding>
}
