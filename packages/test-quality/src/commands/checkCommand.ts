import type { CommandIo } from '@/commands/CommandIo.js'
import { hookFindings } from '@/commands/hookFindings.js'
import { hookObservations } from '@/commands/hookObservations.js'
import { hookReaches } from '@/commands/hookReaches.js'
import { inventoryReport } from '@/commands/inventoryReport.js'
import { readLefthookConfig } from '@/commands/readLefthookConfig.js'
import { lefthookUnread } from '@/observations/lefthookUnread.js'
import { writeReport } from '@/report/writeReport.js'
import { parseCommandArgs } from '@syntopica/gate-kit/parseCommandArgs'

/** Static findings: the suite's config and the git hooks, nothing executed. */
export const checkCommand = async (
  argv: string[],
  io: CommandIo,
): Promise<number> => {
  const { values } = parseCommandArgs(argv, { json: { type: 'boolean' } })
  const lefthook = readLefthookConfig(io)
  const reaches = hookReaches(io, lefthook)
  const inventory = inventoryReport(io, reaches)
  return Promise.resolve(
    writeReport(
      {
        findings: [...inventory.findings, ...hookFindings(reaches)],
        observations: [
          ...inventory.observations,
          ...hookObservations(reaches),
          ...lefthookUnread(lefthook.unread),
        ],
      },
      values['json'] === true,
      io,
    ),
  )
}
