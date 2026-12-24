/** The statement's first 200 characters: a seed insert may be megabytes long. */
export const shortStatement = (sql: string): string =>
  sql.length > 200 ? `${sql.slice(0, 200)}...` : sql
