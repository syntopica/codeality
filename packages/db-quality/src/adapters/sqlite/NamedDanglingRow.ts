/** A row that references nothing: its primary key values as SQL literals, by column, and the foreign key columns it does so through. */
export type NamedDanglingRow = {
  values: Record<string, string>
  through: string[]
}
