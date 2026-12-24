/** How a plan reads one name: `scan` end to end, `index` end to end through an index, `search` only the rows an index finds. */
export type PlanAccess = 'scan' | 'index' | 'search'
