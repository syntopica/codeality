import { isSentIn } from '@/behaviour/isSentIn.js'
import type { SelectedRow } from '@/behaviour/SelectedRow.js'

/**
 * The ticked rows a request leaves out. The kind of value the request names
 * most rows by is taken as the row's id; when it names none, the rows cannot
 * be told apart and nothing is said.
 */
export const rowsNotSentOf = (
  rows: SelectedRow[],
  sent: string,
): SelectedRow[] => {
  const kinds = [...new Set(rows.flatMap(({ keys }) => Object.keys(keys)))]
  const missing = kinds
    .filter((kind) => {
      const values = rows.map(({ keys }) => keys[kind])
      return values.every(Boolean) && new Set(values).size === rows.length
    })
    .map((kind) =>
      rows.filter(({ keys }) => !isSentIn(sent, keys[kind] as string)),
    )
    .filter((left) => left.length < rows.length)
    .sort((a, b) => a.length - b.length)
  return missing[0] ?? []
}
