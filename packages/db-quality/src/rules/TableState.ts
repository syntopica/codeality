import type { StatementRef } from '@/rules/StatementRef.js'

/** What the migrations leave a table with: the statement that created it, and the one that last switched its row level security. */
export type TableState = {
  created?: StatementRef
  rls?: { enabled: boolean; ref: StatementRef }
}
