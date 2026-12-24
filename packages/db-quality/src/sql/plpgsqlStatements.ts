import type { BlockFrame } from '@/sql/BlockFrame.js'
import type { BlockStatement } from '@/sql/BlockStatement.js'
import { BRANCH_KEYWORDS } from '@/sql/BRANCH_KEYWORDS.js'
import { lineBreaksIn } from '@/sql/lineBreaksIn.js'
import { openingKeyword } from '@/sql/openingKeyword.js'
import { splitSqlStatements } from '@/sql/splitSqlStatements.js'
import type { SqlStatement } from '@/sql/SqlStatement.js'

/**
 * The static statements of a PL/pgSQL block, in order and without the control
 * words before them. SQL built at run time (`execute ...`) stays one `execute`
 * statement: what it runs is not known here.
 */
export const plpgsqlStatements = (body: SqlStatement): BlockStatement[] => {
  const found: BlockStatement[] = []
  const open: BlockFrame[] = []
  const enter = (word: string): void => {
    if (word === 'begin' || BRANCH_KEYWORDS.has(word))
      open.push({ branch: word !== 'begin', start: found.length })
    const block = open.at(-1)
    if (word !== 'exception' || block === undefined) return
    block.branch = true
    for (const earlier of found.slice(block.start)) earlier.guarded = true
  }
  for (const { text, line } of splitSqlStatements(body.text, 'nested')) {
    let rest = text
    for (
      let keyword = openingKeyword(rest);
      keyword !== undefined;
      keyword = openingKeyword(rest)
    ) {
      enter(keyword.word)
      rest = rest.slice(keyword.length).trimStart()
    }
    if (/^end\b/i.test(rest)) open.pop()
    else if (rest !== '')
      found.push({
        statement: {
          text: rest,
          line:
            body.line -
            1 +
            line +
            lineBreaksIn(text.slice(0, text.length - rest.length)),
        },
        conditional: open.some(({ branch }) => branch),
        guarded: false,
      })
  }
  return found
}
