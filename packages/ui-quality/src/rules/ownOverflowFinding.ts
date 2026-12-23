import type { ElementBox } from '@/model/ElementBox.js'
import type { RawFinding } from '@/model/RawFinding.js'
import { clipsOverflow } from '@/rules/clipsOverflow.js'

/** Text wider than the element that holds it, cut by that element with no ellipsis. */
export const ownOverflowFinding = (element: ElementBox): RawFinding | null => {
  const overflow = element.scrollWidth - element.clientWidth
  if (
    !clipsOverflow(element) ||
    overflow <= 1 ||
    element.textOverflow === 'ellipsis'
  )
    return null
  return {
    rule: 'text-clipped',
    severity: 'error',
    message: `text is cut ${String(overflow)}px short with no ellipsis: "${element.text}"`,
    subject: element.selector,
    identity: element.selector,
  }
}
