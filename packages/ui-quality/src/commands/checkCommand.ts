import { existsSync } from 'node:fs'
import { join } from 'node:path'

import { BASELINE_FILENAME } from '@/baseline/BASELINE_FILENAME.js'
import { classifyRun } from '@/baseline/classifyRun.js'
import { renderClassified } from '@/baseline/renderClassified.js'
import { runCheck } from '@/check/runCheck.js'
import { writeReport } from '@/check/writeReport.js'
import { assertSingleRoutesOption } from '@/commands/assertSingleRoutesOption.js'
import { CHECK_OPTIONS } from '@/commands/CHECK_OPTIONS.js'
import type { CommandIo } from '@/commands/CommandIo.js'
import { readConfig } from '@/config/readConfig.js'
import { renderFindings } from '@/report/renderFindings.js'
import { renderFindingsJson } from '@/report/renderFindingsJson.js'
import { ExitCode } from '@syntopica/gate-kit/ExitCode'
import { parseCommandArgs } from '@syntopica/gate-kit/parseCommandArgs'
import { readBaseline } from '@syntopica/gate-kit/readBaseline'
import { reportCommandError } from '@syntopica/gate-kit/reportCommandError'

// With a baseline present only new findings fail the run; without one,
// every finding does.
export const checkCommand = async (
  argv: string[],
  io: CommandIo,
): Promise<number> => {
  try {
    const { values } = parseCommandArgs(argv, CHECK_OPTIONS)
    assertSingleRoutesOption(argv)
    const config = readConfig(io.root)
    const routes = values['routes']
    // Read before the capture: a broken baseline must not cost a browser run.
    const baseline = existsSync(join(io.root, BASELINE_FILENAME))
      ? readBaseline(io.root, BASELINE_FILENAME, 'codeality-ui')
      : null
    const result = await runCheck(
      io.root,
      config,
      io.stderr,
      typeof routes === 'string' ? routes : null,
    )
    const report = writeReport(io.root, result)
    io.stderr(`report: ${report}\n`)
    if (values['json'] === true) {
      io.stdout(`${renderFindingsJson(result.findings)}\n`)
    } else if (!baseline) {
      io.stdout(`${renderFindings(result.findings)}\n`)
    }
    if (!baseline) {
      return result.findings.length > 0 ? ExitCode.FINDINGS : ExitCode.OK
    }
    const classified = classifyRun(result.findings, baseline)
    if (values['json'] !== true)
      io.stdout(
        `${renderClassified(classified, baseline, typeof routes === 'string')}\n`,
      )
    return classified.new.length > 0 ? ExitCode.FINDINGS : ExitCode.OK
  } catch (error) {
    return reportCommandError(error, io.stderr)
  }
}
