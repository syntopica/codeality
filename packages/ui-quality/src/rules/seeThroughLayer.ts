import { ancestorsOf } from '@/rules/ancestorsOf.js'
import { descendantsOf } from '@/rules/descendantsOf.js'
import { isModalLayer } from '@/rules/isModalLayer.js'
import { overlapArea } from '@/rules/overlapArea.js'
import type { Rule } from '@/rules/Rule.js'
import { seeThroughLayerOf } from '@/rules/seeThroughLayerOf.js'

// Page text showing through a bar pinned over it, mixed with the bar's own
// text. A layer needs an opaque fill or a backdrop blur, even when the page
// scrolls the text clear of it: the next line scrolls in behind. Only text
// the layer covers in the measured state is seen, so a bar pinned to the top
// is judged on a route with `scroll` set.
export const seeThroughLayer: Rule = ({ elements }) =>
  elements.flatMap((element) => {
    const occluder =
      element.occluder === null ? undefined : elements[element.occluder]
    if (!occluder || isModalLayer(occluder, elements)) return []
    const layer = seeThroughLayerOf(occluder, elements)
    if (!layer || ancestorsOf(element, elements).includes(layer)) return []
    const mixed = [layer, ...descendantsOf(layer, elements)].some(
      (part) => part.text !== '' && overlapArea(part, element) > 0,
    )
    if (!mixed) return []
    return [
      {
        rule: 'see-through-layer',
        severity: 'error',
        message: `"${element.text.slice(0, 40)}" shows through ${layer.selector}, which is pinned over it; give the layer an opaque background or a backdrop blur`,
        subject: layer.selector,
        identity: layer.selector,
      },
    ]
  })
