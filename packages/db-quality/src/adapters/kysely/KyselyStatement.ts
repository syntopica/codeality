/** One compiled query as a capturing driver saw it, parameters made JSON-safe; `generated` holds the indexes of those with a new value on every run. */
export type KyselyStatement = {
  sql: string
  parameters: unknown[]
  generated?: number[]
}
