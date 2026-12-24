/** An unqualified name in a statement: what it names, and whether the statement creates it. */
export type NameUse = {
  kind: 'table' | 'function'
  name: string
  creates: boolean
}
