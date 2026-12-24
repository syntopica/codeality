// `create table x as (select ...)` has no `(` right after the name, so its
// query is not read as a list of columns.
/** A `create table` up to and including the parenthesis that opens its columns. */
export const CREATE_TABLE_PATTERN =
  /^create\s+(?:\w+\s+){0,3}table\s+(?:if\s+not\s+exists\s+)?(?:"[^"]*"|`[^`]*`|[^\s("`])+\s*\(/i
