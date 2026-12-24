/** How better-sqlite3 binds a parameter whose JSON form loses its type: as this SQL literal, or not at all, for the kind of value named. */
export type SqliteBinding = { literal: string } | { refused: string }
