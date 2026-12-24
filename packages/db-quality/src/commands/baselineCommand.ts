import { existsSync } from 'node:fs'
import { join } from 'node:path'

import { acceptEditsFrom } from '@/baseline/acceptEditsFrom.js'
import { BASELINE_FILENAME } from '@/baseline/BASELINE_FILENAME.js'
import { baselineActionFrom } from '@/baseline/baselineActionFrom.js'
import { checkBaseline } from '@/baseline/checkBaseline.js'
import { recordBaseline } from '@/baseline/recordBaseline.js'
import { recordKyselyStep } from '@/baseline/recordKyselyStep.js'
import { runCheck } from '@/check/runCheck.js'
import { sqliteQueriesNotice } from '@/check/sqliteQueriesNotice.js'
import type { CommandIo } from '@/commands/CommandIo.js'
import { legacyConfigNotice } from '@/config/legacyConfigNotice.js'
import { readConfig } from '@/config/readConfig.js'
import { ConfigError } from '@syntopica/gate-kit/ConfigError'
import { ExitCode } from '@syntopica/gate-kit/ExitCode'
import { parseCommandArgs } from '@syntopica/gate-kit/parseCommandArgs'
import { reportCommandError } from '@syntopica/gate-kit/reportCommandError'

export const baselineCommand = (argv: string[], io: CommandIo): number => {
  try {
    const { values, positionals } = parseCommandArgs(argv, {
      'check-stale': { type: 'boolean' },
      'accept-edit': { type: 'string' },
    })
    const action = baselineActionFrom(positionals)
    const acceptEdits = acceptEditsFrom(values, action)
    if (action === 'create' && existsSync(join(io.root, BASELINE_FILENAME))) {
      throw new ConfigError(
        `${BASELINE_FILENAME} exists; use "baseline update" to rewrite it`,
      )
    }
    const config = readConfig(io.root)
    const notice = legacyConfigNotice(config)
    if (notice) io.stderr(`${notice}\n`)
    const skipped = sqliteQueriesNotice(io.runner, io.root, config)
    if (skipped) io.stderr(`${skipped}\n`)
    recordKyselyStep(io, config, action, acceptEdits)
    const findings = runCheck({
      root: io.root,
      config,
      runner: io.runner,
    })
    if (action !== 'check') {
      recordBaseline(io, config, findings, skipped !== undefined)
      return ExitCode.OK
    }
    const classified = checkBaseline(
      io,
      config,
      findings,
      skipped !== undefined,
    )
    const stale =
      values['check-stale'] === true && classified.resolved.length > 0
    return classified.new.length > 0 || stale ? ExitCode.FINDINGS : ExitCode.OK
  } catch (error) {
    return reportCommandError(error, io.stderr)
  }
}
