import type { SqlStatement } from '@/sql/SqlStatement.js'

/** A statement of a PL/pgSQL block: `conditional` inside a branch, a loop or an exception handler, `guarded` when its block has a handler that can swallow its error. */
export type BlockStatement = {
  statement: SqlStatement
  conditional: boolean
  guarded: boolean
}
