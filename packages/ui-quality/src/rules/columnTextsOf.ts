import type { ElementBox } from '@/model/ElementBox.js'
import { textBoxOf } from '@/rules/textBoxOf.js'

/** What each column of a run of rows says, row by row; cells with several texts or none are left out. */
export const columnTextsOf = (
  cells: ElementBox[][],
  children: Map<number, ElementBox[]>,
): string[][] =>
  Array.from({ length: Math.max(...cells.map((row) => row.length)) }, (_, at) =>
    cells.flatMap((row) => {
      const cell = row[at]
      const text = cell ? (textBoxOf(cell, children)?.text ?? '') : ''
      return text === '' ? [] : [text]
    }),
  )
