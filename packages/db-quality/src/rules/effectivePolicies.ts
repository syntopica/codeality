import { applyPolicyChange } from '@/rules/applyPolicyChange.js'
import { applyTableMoves } from '@/rules/applyTableMoves.js'
import type { EffectivePolicy } from '@/rules/EffectivePolicy.js'
import { normalizedStatements } from '@/rules/normalizedStatements.js'
import { parsePolicyChange } from '@/rules/parsePolicyChange.js'
import type { TablePolicies } from '@/rules/TablePolicies.js'
import type { MigrationFile } from '@/sql/MigrationFile.js'

/** The policies the migrations leave in force, each expression with the statement that last set it. */
export const effectivePolicies = (set: MigrationFile[]): TablePolicies => {
  const tables: TablePolicies = new Map()
  for (const { ref, text } of normalizedStatements(set)) {
    applyTableMoves(tables, text)
    const change = parsePolicyChange(ref.statement)
    if (!change) continue
    const policies =
      tables.get(change.table) ?? new Map<string, EffectivePolicy>()
    tables.set(change.table, policies)
    applyPolicyChange(policies, change, ref)
  }
  return tables
}
