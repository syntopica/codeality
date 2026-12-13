import type { StatementRef } from '@/rules/StatementRef.js'

/** An expression and the statement that last set it. */
export type PolicyClause = { ref: StatementRef; unwrapped: boolean }
