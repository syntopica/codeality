import type { CommandIo } from '@/commands/CommandIo.js'
import type { Finding } from '@/model/Finding.js'
import { DEFAULT_PDF_MARGIN } from '@/pdf/DEFAULT_PDF_MARGIN.js'
import { pdfBytesOf } from '@/pdf/pdfBytesOf.js'
import { pdfFindings } from '@/pdf/pdfFindings.js'
import { readPdfPages } from '@/pdf/readPdfPages.js'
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
    const findings: Finding[] = []
    for (const input of positionals) {
      const pages = await pdfBytesOf(io.root, input)
        .then(readPdfPages)
        .catch((error: unknown) => {
          throw new ConfigError(`cannot read ${input}: ${String(error)}`)
        })
      for (const { number, texts } of pages)
        if (texts.length === 0)
          io.stderr(`${input} page ${String(number)}: no text to measure\n`)
      findings.push(...pdfFindings(input, pages, margin))
    }
    const render = values['json'] ? renderFindingsJson : renderFindings
    io.stdout(`${render(findings)}\n`)
    return findings.length > 0 ? ExitCode.FINDINGS : ExitCode.OK
  } catch (error) {
    return reportCommandError(error, io.stderr)
  }
}
