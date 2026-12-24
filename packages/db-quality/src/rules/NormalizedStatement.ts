import type { StatementRef } from '@/rules/StatementRef.js'

/** A statement with its normalized text beside it. */
export type NormalizedStatement = { ref: StatementRef; text: string }
