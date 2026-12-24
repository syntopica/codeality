/** What the query database defines, by lower-cased name: a table's own spelling, a view's `CREATE VIEW` text. */
export type DatabaseNames = {
  tables: Map<string, string>
  views: Map<string, string>
}
