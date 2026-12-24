import type { PolicyClause } from '@/rules/PolicyClause.js'

/** Orders clauses by how bad they are: open to every row, then an auth call per row, then neither. */
export const clauseRisk = (clause: PolicyClause | undefined): number =>
  Number(clause?.permissive === true) * 2 + Number(clause?.unwrapped === true)
