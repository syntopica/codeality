import type { CommandIo } from '@/commands/CommandIo.js'
import { coverageOverheadObservations } from '@/commands/coverageOverheadObservations.js'
import { measureDiagnostics } from '@/commands/measureDiagnostics.js'
import { nodeCandidateFindings } from '@/commands/nodeCandidateFindings.js'
import { readPackageScripts } from '@/commands/readPackageScripts.js'
import { nodeCandidates } from '@/inventory/nodeCandidates.js'
import { fileDurations } from '@/measure/fileDurations.js'
import { parseDurationBreakdown } from '@/measure/parseDurationBreakdown.js'
import { testDurations } from '@/measure/testDurations.js'
import { MEASURE_OPTIONS } from '@/model/MEASURE_OPTIONS.js'
import { domCandidates } from '@/observations/domCandidates.js'
import { hostLoad } from '@/observations/hostLoad.js'
import { memoryUse } from '@/observations/memoryUse.js'
import { phaseSharesObservation } from '@/observations/phaseSharesObservation.js'
import { retriedTests } from '@/observations/retriedTests.js'
import { shardingHint } from '@/observations/shardingHint.js'
import { slowestFiles } from '@/observations/slowestFiles.js'
import { slowestTests } from '@/observations/slowestTests.js'
import { suiteRun } from '@/observations/suiteRun.js'
import { workerProcesses } from '@/observations/workerProcesses.js'
import { writeReport } from '@/report/writeReport.js'
import { environmentDominates } from '@/rules/environmentDominates.js'
import { obsoleteSnapshots } from '@/rules/obsoleteSnapshots.js'
import { setupDominates } from '@/rules/setupDominates.js'
import { parseCommandArgs } from '@syntopica/gate-kit/parseCommandArgs'

/** Runs the suite once, measured; `--node-candidates` adds a run under node, `--coverage-overhead` one with coverage flipped. */
export const measureCommand = async (
  argv: string[],
  io: CommandIo,
): Promise<number> => {
  const { values, positionals } = parseCommandArgs(argv, MEASURE_OPTIONS)
  const run = await io.runVitest(io.root, positionals)
  const breakdown = parseDurationBreakdown(run.stdout)
  const files = io.inventory(io.root)
  const { candidates, domFileCount } = nodeCandidates(
    files,
    (file) => io.readText(file) ?? '',
  )
  const findings = [
    ...environmentDominates(breakdown),
    ...setupDominates(breakdown),
    ...obsoleteSnapshots(run.stdout),
    ...(values['node-candidates'] === true
      ? await nodeCandidateFindings(io, candidates)
      : []),
  ]
  const observations = [
    suiteRun(run),
    ...domCandidates(candidates, domFileCount),
    ...measureDiagnostics(io, values, files),
    ...retriedTests(run.report),
    ...shardingHint(run, positionals, readPackageScripts(io)),
    hostLoad(run.host),
    ...phaseSharesObservation(breakdown),
    ...slowestFiles(
      run.report ? fileDurations(run.report) : [],
      Number(values['top'] ?? 10),
    ),
    ...slowestTests(
      run.report ? testDurations(run.report) : [],
      Number(values['top'] ?? 10),
    ),
    ...memoryUse(run.rssSamplesMb),
    ...workerProcesses(run.workerSamples),
    ...(values['coverage-overhead'] === true
      ? await coverageOverheadObservations(io, run, positionals)
      : []),
  ]
  return writeReport({ findings, observations }, values['json'] === true, io)
}
