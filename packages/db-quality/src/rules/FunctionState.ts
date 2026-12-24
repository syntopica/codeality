import type { StatementRef } from '@/rules/StatementRef.js'

/** A function the migrations leave in place: who it runs as, whether it pins its search_path, and the statement that last set that. */
export type FunctionState = {
  name: string
  args: string[] | undefined
  definer: boolean
  pinned: boolean
  ref: StatementRef
}
