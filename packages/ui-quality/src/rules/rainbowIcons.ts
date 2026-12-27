import { distinctHues } from '@/rules/distinctHues.js'
import { iconHueOf } from '@/rules/iconHueOf.js'
import { listRowsOf } from '@/rules/listRowsOf.js'
import { MIN_RAINBOW_HUES } from '@/rules/MIN_RAINBOW_HUES.js'
import type { Rule } from '@/rules/Rule.js'

// Opt-in, through `enable: ["rainbow-icons"]`: a different colour on each row
// tells the reader to look for a meaning that is not there, but some products
// colour their categories on purpose.
export const rainbowIcons: Rule = ({ elements }, context) => {
  if (!context.enabled.includes('rainbow-icons')) return []
  return listRowsOf(elements).flatMap((rows) => {
    const hues = distinctHues(
      rows.flatMap((row) => iconHueOf(row, elements) ?? []),
    )
    const [first] = rows
    if (!first || hues.length < MIN_RAINBOW_HUES) return []
    return [
      {
        rule: 'rainbow-icons',
        severity: 'error',
        message: `the icons of ${String(rows.length)} like rows use ${String(hues.length)} different colours; draw them in one and keep colour for what needs attention`,
        subject: first.selector,
        identity: first.signature,
      },
    ]
  })
}
