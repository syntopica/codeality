import { childrenIndexOf } from '@/rules/childrenIndexOf.js'
import { leadingIconGapOf } from '@/rules/leadingIconGapOf.js'
import { MAX_ICON_TEXT_GAP } from '@/rules/MAX_ICON_TEXT_GAP.js'
import type { Rule } from '@/rules/Rule.js'

// An icon and the label it belongs to are one thing, so the space between
// them is the smallest on the screen. Only the icon that opens a control
// counts: a chevron or a shortcut at the far end is pushed there on purpose.
export const iconTextGap: Rule = ({ elements }) => {
  const children = childrenIndexOf(elements)
  return elements.flatMap((control) => {
    if (!control.tappable) return []
    const gap = leadingIconGapOf(control, children)
    if (gap === null || gap <= MAX_ICON_TEXT_GAP) return []
    return [
      {
        rule: 'icon-text-gap',
        severity: 'error',
        message: `the icon sits ${String(Math.round(gap))}px from its label; keep it within ${String(MAX_ICON_TEXT_GAP)}px so the two read as one`,
        subject: control.selector,
        identity: control.signature,
      },
    ]
  })
}
