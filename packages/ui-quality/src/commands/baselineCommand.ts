import { existsSync } from 'node:fs'
import { join } from 'node:path'

import { BASELINE_FILENAME } from '@/baseline/BASELINE_FILENAME.js'
import { baselineActionFrom } from '@/baseline/baselineActionFrom.js'
import { classifyRun } from '@/baseline/classifyRun.js'
import { recordedMeasurements } from '@/baseline/recordedMeasurements.js'
import { renderClassified } from '@/baseline/renderClassified.js'
import { isUnmeasured } from '@/check/isUnmeasured.js'
import { runCheck } from '@/check/runCheck.js'
import { writeReport } from '@/check/writeReport.js'
import type { CommandIo } from '@/commands/CommandIo.js'
import { readConfig } from '@/config/readConfig.js'
import { PACKAGE_VERSION } from '@/packageVersion.js'
import { renderFindings } from '@/report/renderFindings.js'
import { ConfigError } from '@syntopica/gate-kit/ConfigError'
import { ExitCode } from '@syntopica/gate-kit/ExitCode'
import { parseCommandArgs } from '@syntopica/gate-kit/parseCommandArgs'
import { readBaseline } from '@syntopica/gate-kit/readBaseline'
import { reportCommandError } from '@syntopica/gate-kit/reportCommandError'
import { writeBaseline } from '@syntopica/gate-kit/writeBaseline'

export const baselineCommand = async (
  argv: string[],
  io: CommandIo,
): Promise<number> => {
  try {
    const { values, positionals } = parseCommandArgs(argv, {
      'check-stale': { type: 'boolean' },
    })
    const action = baselineActionFrom(positionals)
    if (action === 'create' && existsSync(join(io.root, BASELINE_FILENAME))) {
      throw new ConfigError(
        `${BASELINE_FILENAME} exists; use "baseline update" to rewrite it`,
      )
    }
    const config = readConfig(io.root)
    // Read before the capture: a broken baseline must not cost a browser run.
    const baseline =
      action === 'check'
        ? readBaseline(io.root, BASELINE_FILENAME, 'codeality-ui')
        : null
    const result = await runCheck(io.root, config, io.stderr)
    writeReport(io.root, result)
    if (!baseline) {
      const failed = result.findings.filter(isUnmeasured)
      if (failed.length > 0) {
        io.stderr(
          `${renderFindings(failed)}\n${BASELINE_FILENAME} was not written: a baseline needs every screen measured, with its accessibility audit\n`,
        )
        return ExitCode.INFRASTRUCTURE
      }
      writeBaseline(io.root, BASELINE_FILENAME, {
        schemaVersion: 1,
        toolVersion: PACKAGE_VERSION,
        entries: result.findings.map((finding) => finding.fingerprint),
        measurements: recordedMeasurements(result.findings),
      })
      io.stdout(
        `recorded ${String(result.findings.length)} findings in ${BASELINE_FILENAME}\n`,
      )
      return ExitCode.OK
    }
    const classified = classifyRun(result.findings, baseline)
    io.stdout(`${renderClassified(classified, baseline)}\n`)
    const stale =
      values['check-stale'] === true && classified.resolved.length > 0
    return classified.new.length > 0 || stale ? ExitCode.FINDINGS : ExitCode.OK
  } catch (error) {
    return reportCommandError(error, io.stderr)
  }
}
