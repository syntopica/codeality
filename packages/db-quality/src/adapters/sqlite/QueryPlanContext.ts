import type { DatabaseNames } from '@/adapters/sqlite/DatabaseNames.js'
import type { DisableEntry } from '@/config/DisableEntry.js'
import type { CommandRunner } from '@/tools/CommandRunner.js'

/** What the plan check needs: the readable database, what it defines and the row threshold. */
export type QueryPlanContext = DatabaseNames & {
  runner: CommandRunner
  root: string
  database: string
  minRows: number
  disabled: DisableEntry[]
}
