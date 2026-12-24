/** The plan rows around the subquery of a bare `SELECT EXISTS (...)`. */
export const EXISTS_ROWS = /^(?:SCAN CONSTANT ROW|SCALAR SUBQUERY \d+)$/
