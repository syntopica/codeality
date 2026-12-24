import type { CommandIo } from '@/commands/CommandIo.js'
import { nodeVerifiable } from '@/inventory/nodeVerifiable.js'
import { passingFiles } from '@/measure/passingFiles.js'
import type { Report } from '@/model/Report.js'
import { unverifiedCandidates } from '@/observations/unverifiedCandidates.js'
import { nodeMovable } from '@/rules/nodeMovable.js'
import { nodeRerunFailed } from '@/rules/nodeRerunFailed.js'

/**
 * Runs the DOM-free candidates under node and reports the ones that pass.
 * vitest does not apply `--environment` to `test.projects`, so its inventory
 * under the same flag says first which candidates would really run in node.
 */
export const nodeCandidateReport = async (
  io: CommandIo,
  candidates: string[],
): Promise<Report> => {
  if (candidates.length === 0) return { findings: [], observations: [] }
  const verifiable = nodeVerifiable(candidates, io.inventory(io.root, 'node'))
  const observations = unverifiedCandidates(
    candidates.filter((file) => !verifiable.includes(file)),
  )
  if (verifiable.length === 0) return { findings: [], observations }
  const run = await io.runVitest(io.root, [
    '--environment',
    'node',
    ...verifiable,
  ])
  return {
    findings:
      run.report === null
        ? [nodeRerunFailed(run)]
        : nodeMovable(passingFiles(run.report), candidates.length),
    observations,
  }
}
