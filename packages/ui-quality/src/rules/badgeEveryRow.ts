import { descendantsOf } from '@/rules/descendantsOf.js'
import { isBadge } from '@/rules/isBadge.js'
import { listRowsOf } from '@/rules/listRowsOf.js'
import type { Rule } from '@/rules/Rule.js'
import { shownTextOf } from '@/rules/shownTextOf.js'

// Opt-in, through `enable: ["badge-every-row"]`: a badge on every row marks
// none of them, but many back offices keep a status chip per row on purpose,
// so nothing is reported unless a project asks for the convention.
export const badgeEveryRow: Rule = (snapshot, context) => {
  if (!context.enabled.includes('badge-every-row')) return []
  const { elements } = snapshot
  return listRowsOf(elements).flatMap((rows) => {
    const badges = rows.flatMap(
      (row) =>
        descendantsOf(row, elements).find((box) => isBadge(box, elements)) ??
        [],
    )
    const [first] = badges
    if (!first || badges.length < rows.length) return []
    const words = new Set(badges.map((badge) => shownTextOf(badge, elements)))
    return [
      {
        rule: 'badge-every-row',
        severity: 'error',
        message: `all ${String(rows.length)} rows carry a badge (${[...words].slice(0, 3).join(', ')}); keep it for the rows that need attention`,
        subject: first.selector,
        identity: first.signature,
      },
    ]
  })
}
