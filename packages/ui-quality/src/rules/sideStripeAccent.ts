import { isCardLike } from '@/rules/isCardLike.js'
import { isSurface } from '@/rules/isSurface.js'
import { isUserContent } from '@/rules/isUserContent.js'
import { pageBackdropOf } from '@/rules/pageBackdropOf.js'
import type { Rule } from '@/rules/Rule.js'
import { stripeChildSideOf } from '@/rules/stripeChildSideOf.js'
import { stripeShadowSideOf } from '@/rules/stripeShadowSideOf.js'
import { stripeSideOf } from '@/rules/stripeSideOf.js'

// A card with one thick coloured stripe on its left or right edge is the
// "callout" a template reaches for. The side stripe is the tell, not the
// callout, so quotations, authored content and the marker of a selected or
// current item are left alone. A
// design system that does this on purpose lists it under `disable`.
export const sideStripeAccent: Rule = (snapshot) => {
  const { elements } = snapshot
  const canvas = pageBackdropOf(snapshot.rootBackgrounds)
  return elements.flatMap((box) => {
    const border = stripeSideOf(box)
    const side =
      border ?? stripeShadowSideOf(box) ?? stripeChildSideOf(box, elements)
    if (!side || isUserContent(box, elements)) return []
    // The selected or current item, or its first cell, says so with the stripe.
    const marked = [box, elements[box.parent ?? -1]]
    if (marked.some((at) => at?.marksCurrent)) return []
    // Beside a stripe of its own element the padding belongs to the content.
    const isCallout = border ? isCardLike : isSurface
    if (!isCallout(box, elements, canvas)) return []
    return [
      {
        rule: 'side-stripe-accent',
        severity: 'error',
        message: `a card with a ${side}-edge accent stripe; mark it with an icon, a heading or a tinted fill instead`,
        subject: box.selector,
        identity: box.signature,
      },
    ]
  })
}
