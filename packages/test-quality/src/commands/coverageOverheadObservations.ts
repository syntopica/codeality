import type { CommandIo } from '@/commands/CommandIo.js'
import { ranWithCoverage } from '@/measure/ranWithCoverage.js'
import type { Observation } from '@/model/Observation.js'
import type { VitestRun } from '@/model/VitestRun.js'
import { coverageOverhead } from '@/observations/coverageOverhead.js'
import { makeScratchDirectory } from '@/tools/makeScratchDirectory.js'
import { removeScratchDirectory } from '@/tools/removeScratchDirectory.js'

/**
 * Reruns the suite with coverage flipped from the first run and compares the
 * two wall times. The rerun writes its report to a scratch directory and
 * never lets vitest rewrite the thresholds in the project's config.
 */
export const coverageOverheadObservations = async (
  io: CommandIo,
  first: VitestRun,
  args: string[],
): Promise<Observation[]> => {
  const firstHadCoverage = ranWithCoverage(first.stdout)
  const scratch = makeScratchDirectory('codeality-test-coverage-')
  try {
    const second = await io.runVitest(io.root, [
      ...args,
      `--coverage.enabled=${String(!firstHadCoverage)}`,
      `--coverage.reportsDirectory=${scratch}`,
      '--coverage.thresholds.autoUpdate=false',
    ])
    return firstHadCoverage
      ? coverageOverhead(first, second)
      : coverageOverhead(second, first)
  } finally {
    removeScratchDirectory(scratch)
  }
}
