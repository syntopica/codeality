/** An index or key, by its name in the schema of its table; an expression has no column name. */
export type TableIndex = {
  name: string
  columns: (string | undefined)[]
  unique: boolean
}
