import { callEnd } from '@/adapters/eslint/callEnd.js'
import type { EslintMessage } from '@/adapters/eslint/EslintMessage.js'
import { sourceOffset } from '@/adapters/eslint/sourceOffset.js'

// eslint-plugin-drizzle reports only `db.delete`, without the table, so the
// arguments that follow the reported range belong to it. The line is left out:
// code inserted above must not renew the finding.
/** The code an ESLint message points at, with the call arguments right after it, whitespace collapsed; undefined without a range. */
export const reportedSource = (
  source: string,
  { line, column, endLine, endColumn }: EslintMessage,
): string | undefined => {
  if (!line || !column || !endLine || !endColumn) return undefined
  const lines = source.split('\n')
  const text = source.slice(
    sourceOffset(lines, line, column),
    callEnd(source, sourceOffset(lines, endLine, endColumn)),
  )
  return text.replaceAll(/\s+/g, ' ').trim() || undefined
}
