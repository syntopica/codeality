/** Plan nodes whose row estimate is the function's own `ROWS` value (1000 when it has none), which no ANALYZE changes. */
export const SOURCES_WITH_DECLARED_ROWS = [
  'Function Scan',
  'ProjectSet',
  'Table Function Scan',
]
