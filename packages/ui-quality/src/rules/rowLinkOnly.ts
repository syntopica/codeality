import { listRowsOf } from '@/rules/listRowsOf.js'
import { openLinkOf } from '@/rules/openLinkOf.js'
import type { Rule } from '@/rules/Rule.js'
import { shownTextOf } from '@/rules/shownTextOf.js'

// A row that opens something is pressed anywhere, and a small "View" at its
// end makes the reader aim for it. A row with a second link or control keeps
// its targets apart and is left alone.
export const rowLinkOnly: Rule = (snapshot) => {
  const { elements } = snapshot
  return listRowsOf(elements).flatMap((rows) => {
    const links = rows.flatMap((row) => openLinkOf(row, elements) ?? [])
    const [first] = links
    if (!first || links.length < rows.length) return []
    return [
      {
        rule: 'row-link-only',
        severity: 'error',
        message: `${String(rows.length)} rows open only through a small "${shownTextOf(first, elements)}" link; stretch the link over the whole row`,
        subject: first.selector,
        identity: first.signature,
      },
    ]
  })
}
