/** The start of an `alter table` action that defines a column, up to the column's name or the `(` of MySQL's `add (...)`. */
export const COLUMN_ACTION_PATTERN =
  /^(?:change\s+(?:column\s+)?\S+|(?:add|modify|alter)(?:\s+column)?)(?:\s+|(?=\())(?:if\s+(?:not\s+)?exists\s+)?/i
