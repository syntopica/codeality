import { lineBreaksIn } from '@/sql/lineBreaksIn.js'
import { quotedSpanEnd } from '@/sql/quotedSpanEnd.js'
import type { SqlStatement } from '@/sql/SqlStatement.js'

/** The PL/pgSQL code of a `do` statement and the line it starts on; undefined for any other statement or language. */
export const doBlockBody = ({
  text,
  line,
}: SqlStatement): SqlStatement | undefined => {
  const head = /^do\b\s*(?:language\s+\S+\s+)?/i.exec(text)?.[0]
  if (head === undefined) return undefined
  const end = quotedSpanEnd(text, head.length)
  if (end === undefined) return undefined
  const language = /\blanguage\s+["']?(\w+)/i.exec(head + text.slice(end))?.[1]
  if ((language ?? 'plpgsql').toLowerCase() !== 'plpgsql') return undefined
  const mark = /^\$[^$]*\$|^['"]/.exec(text.slice(head.length, end))?.[0] ?? ''
  const start = head.length + mark.length
  const body = text.slice(start, end - mark.length)
  return {
    text: mark === "'" ? body.replaceAll("''", "'") : body,
    line: line + lineBreaksIn(text.slice(0, start)),
  }
}
