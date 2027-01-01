import { buttonGap } from '@/rules/buttonGap.js'
import { childrenIndexOf } from '@/rules/childrenIndexOf.js'
import { isSeparateButton } from '@/rules/isSeparateButton.js'
import { MIN_BUTTON_GAP } from '@/rules/MIN_BUTTON_GAP.js'
import type { Rule } from '@/rules/Rule.js'

/** Use rendered edges, so wrapping, margins and distributed space count. */
export const buttonSpacing: Rule = ({ elements }) => {
  const index = childrenIndexOf(elements)
  return elements.flatMap((parent) => {
    if (
      !['flex', 'inline-flex', 'grid', 'inline-grid'].includes(
        parent.display,
      ) ||
      ['tablist', 'radiogroup', 'toolbar', 'group'].includes(parent.role) ||
      parent.tag === 'nav'
    )
      return []
    const buttons = index.get(parent.id)?.filter(isSeparateButton) ?? []
    return buttons.flatMap((button, n) => {
      const other = buttons.find(
        (candidate, j) =>
          j > n && buttonGap(button, candidate) < MIN_BUTTON_GAP,
      )
      if (!other) return []
      return [
        {
          rule: 'button-spacing',
          severity: 'error' as const,
          subject: button.selector,
          identity:
            parent.selector + ' ' + button.signature + ' ' + other.signature,
          message: `buttons are ${String(buttonGap(button, other))}px apart. Leave at least ${String(MIN_BUTTON_GAP)}px before ${other.selector}`,
        },
      ]
    })
  })
}
