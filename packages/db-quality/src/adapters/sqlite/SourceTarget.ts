/** What a source reads: a real table, something the statement derives (a CTE, a view), or a name nothing explains. */
export type SourceTarget = { table: string } | 'derived' | 'unknown'
