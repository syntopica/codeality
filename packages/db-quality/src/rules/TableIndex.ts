/** An index or key, by its name in the schema of its table; an expression has no column name. */
export type TableIndex = {
  name: string
  columns: (string | undefined)[]
  unique: boolean
  /** The words of the WHERE clause of a partial index, column names among them. */
  condition?: string[]
}
