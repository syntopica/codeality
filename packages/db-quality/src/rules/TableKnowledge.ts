/** What the migrations say about a table's access paths: every indexed leading column, and the columns unique on their own. */
export type TableKnowledge = { indexed: Set<string>; unique: Set<string> }
