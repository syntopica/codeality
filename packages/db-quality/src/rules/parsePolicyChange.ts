import { normalizeSqlText } from '@/model/normalizeSqlText.js'
import type { PolicyChange } from '@/rules/PolicyChange.js'
import { parsePolicyDrop } from '@/rules/parsePolicyDrop.js'
import { parsePolicyWrite } from '@/rules/parsePolicyWrite.js'
import type { SqlStatement } from '@/sql/SqlStatement.js'

/** The policy change a statement makes, undefined for any other statement. */
export const parsePolicyChange = (
  statement: SqlStatement,
): PolicyChange | undefined => {
  const text = normalizeSqlText(statement.text)
  return parsePolicyDrop(text) ?? parsePolicyWrite(text)
}
