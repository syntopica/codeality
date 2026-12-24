/** A call of a built-in aggregate, which reads every row before it answers. `min` and `max` of several values are not one, and count as one here. */
export const AGGREGATE_CALL =
  /\b(?:avg|count|group_concat|jsonb?_group_\w+|max|median|min|percentile\w*|string_agg|sum|total)\s*\(/i
