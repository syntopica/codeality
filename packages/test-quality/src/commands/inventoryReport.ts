import type { CommandIo } from '@/commands/CommandIo.js'
import { nodeCandidates } from '@/inventory/nodeCandidates.js'
import type { HookReach } from '@/model/HookReach.js'
import type { Report } from '@/model/Report.js'
import { coverageReporters } from '@/observations/coverageReporters.js'
import { domCandidates } from '@/observations/domCandidates.js'
import { hookCoverageHtml } from '@/observations/hookCoverageHtml.js'
import { realSleeps } from '@/observations/realSleeps.js'
import { duplicateRuns } from '@/rules/duplicateRuns.js'
import { floatingProperties } from '@/rules/floatingProperties.js'
import { inventoryUnavailable } from '@/rules/inventoryUnavailable.js'
import { nodeProjectDomSetup } from '@/rules/nodeProjectDomSetup.js'
import { InventoryError } from '@/tools/InventoryError.js'

/** What the suite's own vitest config says it runs, without running it. */
export const inventoryReport = (
  io: CommandIo,
  reaches: HookReach[],
): Report => {
  let files
  try {
    files = io.inventory(io.root)
  } catch (error) {
    if (!(error instanceof InventoryError)) throw error
    return { findings: [inventoryUnavailable(error)], observations: [] }
  }
  const { candidates, domFileCount } = nodeCandidates(
    files,
    (file) => io.readText(file) ?? '',
  )
  return {
    findings: [
      ...duplicateRuns(files),
      ...nodeProjectDomSetup(files, io.readText),
      ...floatingProperties(files, io.readText),
    ],
    observations: [
      ...domCandidates(candidates, domFileCount),
      ...coverageReporters(files),
      ...realSleeps(files, io.readText),
      ...hookCoverageHtml(files, reaches),
    ],
  }
}
