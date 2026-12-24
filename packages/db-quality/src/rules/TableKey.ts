/** A `primary key` or `unique` as a column or table constraint declares it. */
export type TableKey = {
  kind: 'primary key' | 'unique'
  name: string | undefined
  columns: string[]
}
