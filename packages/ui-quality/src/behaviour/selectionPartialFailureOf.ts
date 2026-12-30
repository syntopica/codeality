import { FAILURE_WORD } from '@/behaviour/FAILURE_WORD.js'
import { isSentIn } from '@/behaviour/isSentIn.js'
import { LEFT_OUT_WORD } from '@/behaviour/LEFT_OUT_WORD.js'
import { newLinesOf } from '@/behaviour/newLinesOf.js'
import { rowsNotSentOf } from '@/behaviour/rowsNotSentOf.js'
import type { ScreenLines } from '@/behaviour/ScreenLines.js'
import type { SelectedRow } from '@/behaviour/SelectedRow.js'
import type { BehaviourFailure } from '@/model/BehaviourFailure.js'

/**
 * Judges a selection action that sent only some ticked rows. The reader is
 * told when the screen says something was left out, or when what appeared
 * names a missing row or counts either side. A reported failure is not judged.
 */
export const selectionPartialFailureOf = (
  action: string,
  rows: SelectedRow[],
  writes: string,
  { before, after }: ScreenLines,
): BehaviourFailure | null => {
  const missing = rowsNotSentOf(rows, writes)
  if (!missing.length) return null
  const news = newLinesOf(before, after, '').join('\n')
  const sent = rows.filter((row) => !missing.includes(row))
  const common = new Set(sent.flatMap(({ texts }) => texts))
  const told =
    [...before, ...after].some((line) => LEFT_OUT_WORD.test(line)) ||
    FAILURE_WORD.test(news) ||
    [missing.length, sent.length].some((count) =>
      isSentIn(news, String(count)),
    ) ||
    missing.some(({ texts }) =>
      texts.some((text) => !common.has(text) && isSentIn(news, text)),
    )
  if (told) return null
  // Positions only: a row's text is record data, such as a customer's name.
  const positions = missing.map((row) => String(rows.indexOf(row) + 1))
  return {
    rule: 'selection-partial',
    subject: `selection action "${action}"`,
    message: `sends ${String(sent.length)} of ${String(rows.length)} ticked rows and nothing on screen says which or how many were left out: ticked ${positions.length === 1 ? 'row' : 'rows'} ${positions.join(', ')}`,
  }
}
