import type { CommandIo } from '@/commands/CommandIo.js'
import { nodeVerifiable } from '@/inventory/nodeVerifiable.js'
import { passingFiles } from '@/measure/passingFiles.js'
import type { Report } from '@/model/Report.js'
import { unverifiedCandidates } from '@/observations/unverifiedCandidates.js'
import { nodeMovable } from '@/rules/nodeMovable.js'
import { nodeRerunErrored } from '@/rules/nodeRerunErrored.js'
import { nodeRerunFailed } from '@/rules/nodeRerunFailed.js'

/**
 * Runs the DOM-free candidates under node and reports the ones that pass.
 * vitest does not apply `--environment` to `test.projects`, so its inventory
 * under the same flag says first which candidates would really run in node.
 * Its file filters match substrings, so the rerun may run other files too; they
 * are left out. The rerun collects no coverage: a part of the suite would
 * replace the project's report.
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
    '--coverage.enabled=false',
    ...verifiable,
  ])
  if (run.report === null)
    return { findings: [nodeRerunFailed(run)], observations }
  const errored = nodeRerunErrored(run)
  if (errored.length > 0) return { findings: errored, observations }
  const passing = passingFiles(run.report).filter((file) =>
    verifiable.includes(file),
  )
  return { findings: nodeMovable(passing, candidates.length), observations }
}
