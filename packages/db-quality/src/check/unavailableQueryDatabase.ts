import { probeQueryDatabase } from '@/adapters/sqlite/probeQueryDatabase.js'
import type { DbQualityConfig } from '@/config/DbQualityConfig.js'
import type { CommandRunner } from '@/tools/CommandRunner.js'
import { ToolMissingError } from '@/tools/ToolMissingError.js'

// A missing sqlite3 is left for the check itself to report, where the gate
// can name the stage it broke.
/** Which configured query database this run cannot read, and why; undefined when it can or none is configured. */
export const unavailableQueryDatabase = (
  runner: CommandRunner,
  root: string,
  config: DbQualityConfig,
): string | undefined => {
  const database = config.sqlite?.queries?.database
  if (database === undefined) return undefined
  try {
    const probe = probeQueryDatabase(runner, root, database)
    return 'unavailable' in probe
      ? `${probe.path} ${probe.unavailable}`
      : undefined
  } catch (error) {
    if (error instanceof ToolMissingError) return undefined
    throw error
  }
}
