import type { CommandIo } from '@/commands/CommandIo.js'
import { DEFAULT_PDF_MARGIN } from '@/pdf/DEFAULT_PDF_MARGIN.js'
import { pdfInputsOf } from '@/pdf/pdfInputsOf.js'
import { renderFindings } from '@/report/renderFindings.js'
import { renderFindingsJson } from '@/report/renderFindingsJson.js'
import { ConfigError } from '@syntopica/gate-kit/ConfigError'
import { ExitCode } from '@syntopica/gate-kit/ExitCode'
import { parseCommandArgs } from '@syntopica/gate-kit/parseCommandArgs'
import { reportCommandError } from '@syntopica/gate-kit/reportCommandError'

export const pdfCommand = async (
  argv: string[],
  io: CommandIo,
): Promise<number> => {
  try {
    const { values, positionals } = parseCommandArgs(argv, {
      json: { type: 'boolean' },
      margin: { type: 'string' },
    })
    const margin = Number(values['margin'] ?? DEFAULT_PDF_MARGIN)
    if (positionals.length === 0 || !(margin >= 0))
      throw new ConfigError(
        'usage: codeality-ui pdf [--json] [--margin <points>] <file or URL>...',
      )
    const { findings, unreadable } = await pdfInputsOf(
      io.root,
      positionals,
      margin,
      io.stderr,
    )
    const render = values['json'] ? renderFindingsJson : renderFindings
    // No report when nothing was read: an empty one would look like a pass.
    if (unreadable.length < positionals.length)
      io.stdout(`${render(findings)}\n`)
    // After the findings: one bad input does not discard the other documents.
    if (unreadable.length > 0) throw new ConfigError(unreadable.join('\n'))
    return findings.length > 0 ? ExitCode.FINDINGS : ExitCode.OK
  } catch (error) {
    return reportCommandError(error, io.stderr)
  }
}
