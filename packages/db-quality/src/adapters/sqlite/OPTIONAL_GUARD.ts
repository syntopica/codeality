/** An optional parameter, in every spelling SQLite binds, tested for NULL beside an OR. */
export const OPTIONAL_GUARD =
  /(?<param>\?\d*|[:@$][a-z_]\w*)\s+is\s+null\s+or\b|\bor\s+(?<trailing>\?\d*|[:@$][a-z_]\w*)\s+is\s+null\b/gi
