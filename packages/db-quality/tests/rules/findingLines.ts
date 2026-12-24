import type { SqlRule } from '@/rules/SqlRule.js'
import { migrationSetFrom } from '@tests/rules/migrationSetFrom.js'

/** `line subject` of each finding of one rule on a single migration made of these statements, one per line. */
export const findingLines = (
  rule: SqlRule,
  ...statements: string[]
): string[] =>
  rule
    .run(migrationSetFrom({ 'm.sql': `${statements.join(';\n')};` }))
    .map((finding) => `${String(finding.line)} ${finding.subject}`)
