/** The keywords that start a clause, and whether what follows decides which rows are read: a select list and a SET list only compute values. */
export const GUARD_CLAUSES = new Map([
  ['from', true],
  ['group', true],
  ['having', true],
  ['limit', true],
  ['on', true],
  ['order', true],
  ['returning', true],
  ['select', false],
  ['set', false],
  ['values', true],
  ['where', true],
])
