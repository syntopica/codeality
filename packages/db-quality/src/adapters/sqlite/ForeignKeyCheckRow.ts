/** One violation; `rowid` is null when the table is WITHOUT ROWID, and `fkid` is the key's id in `foreign_key_list`. */
export type ForeignKeyCheckRow = {
  table: string
  rowid: number | null
  parent: string
  fkid: number
}
