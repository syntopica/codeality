import type { ElementBox } from '@/model/ElementBox.js'
import { childrenIndexOf } from '@/rules/childrenIndexOf.js'
import { isPainted } from '@/rules/isPainted.js'
import { MAX_STRIPE_CHILD_WIDTH } from '@/rules/MAX_STRIPE_CHILD_WIDTH.js'
import { STRIPE_MIN_WIDTH } from '@/rules/STRIPE_MIN_WIDTH.js'

/**
 * `left` or `right` when an empty filled child runs along that edge of the
 * box, the stripe drawn as an element instead of a border; null otherwise.
 * A link or a tab marks the current one this way, and a drag handle is a
 * control: neither is an accent. shortcut: `::before` and inset shadows are
 * not read, extend the probe when a page needs it.
 */
export const stripeChildSideOf = (
  box: ElementBox,
  elements: ElementBox[],
): 'left' | 'right' | null => {
  if (box.tappable) return null
  const index = childrenIndexOf(elements)
  const stripe = (index.get(box.id) ?? []).find(
    (child) =>
      child.text === '' &&
      !index.has(child.id) &&
      isPainted(child.backgroundColor) &&
      !child.cursor.endsWith('resize') &&
      child.width >= STRIPE_MIN_WIDTH &&
      child.width <= MAX_STRIPE_CHILD_WIDTH &&
      child.height >= box.height * 0.9 - 2,
  )
  if (!stripe) return null
  if (stripe.x - box.x <= 2) return 'left'
  const rest = box.x + box.width - stripe.x - stripe.width
  return rest <= 2 ? 'right' : null
}
