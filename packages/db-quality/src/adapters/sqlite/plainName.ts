/** An identifier as SQLite compares it: without its `"`, `[]` or backtick quotes, in lower case. */
export const plainName = (identifier: string): string =>
  identifier.replaceAll(/^["[`]|["\]`]$/g, '').toLowerCase()
