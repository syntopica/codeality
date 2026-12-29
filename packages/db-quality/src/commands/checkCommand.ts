import { checkNotices } from '@/check/checkNotices.js'
import { noStackNotice } from '@/check/noStackNotice.js'
import { renderFindings } from '@/check/renderFindings.js'
import { renderFindingsJson } from '@/check/renderFindingsJson.js'
import { runCheck } from '@/check/runCheck.js'
import type { CommandIo } from '@/commands/CommandIo.js'
import { legacyConfigNotice } from '@/config/legacyConfigNotice.js'
import { readConfig } from '@/config/readConfig.js'
import { ExitCode } from '@syntopica/gate-kit/ExitCode'
import { parseCommandArgs } from '@syntopica/gate-kit/parseCommandArgs'
import { reportCommandError } from '@syntopica/gate-kit/reportCommandError'

export const checkCommand = (argv: string[], io: CommandIo): number => {
  try {
    const { values } = parseCommandArgs(argv, { json: { type: 'boolean' } })
    const config = readConfig(io.root)
    const notice = legacyConfigNotice(config)
    if (notice) io.stderr(`${notice}\n`)
    const empty = noStackNotice(config)
    if (empty) io.stderr(`${empty}\n`)
    for (const line of checkNotices(io.runner, io.root, config))
      io.stderr(`${line}\n`)
    const findings = runCheck({
      root: io.root,
      config,
      runner: io.runner,
    })
    io.stdout(
      `${values['json'] === true ? renderFindingsJson(findings, 'codeality-db check --json') : renderFindings(findings)}\n`,
    )
    return findings.length > 0 ? ExitCode.FINDINGS : ExitCode.OK
  } catch (error) {
    return reportCommandError(error, io.stderr)
  }
}
