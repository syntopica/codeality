import { accessStatements } from '@/rules/accessStatements.js'
import { applyPolicyChange } from '@/rules/applyPolicyChange.js'
import { applyTableMoves } from '@/rules/applyTableMoves.js'
import type { EffectivePolicy } from '@/rules/EffectivePolicy.js'
import { parsePolicyChange } from '@/rules/parsePolicyChange.js'
import type { TablePolicies } from '@/rules/TablePolicies.js'
import type { MigrationFile } from '@/sql/MigrationFile.js'

/** The policies the migrations leave in force, each expression with the statement that last set it. */
export const effectivePolicies = (set: MigrationFile[]): TablePolicies => {
  const tables: TablePolicies = new Map()
  for (const statement of accessStatements(set)) {
    applyTableMoves(tables, statement.text)
    const change = parsePolicyChange(statement.text)
    if (!change) continue
    const policies =
      tables.get(change.table) ?? new Map<string, EffectivePolicy>()
    tables.set(change.table, policies)
    applyPolicyChange(policies, change, statement)
  }
  return tables
}
