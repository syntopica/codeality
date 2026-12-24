import type { ElementBox } from '@/model/ElementBox.js'
import { ancestorsOf } from '@/rules/ancestorsOf.js'
import { CODE_TAGS } from '@/rules/CODE_TAGS.js'
import { isLinkStrip } from '@/rules/isLinkStrip.js'
import { staysInLink } from '@/rules/staysInLink.js'
import { WIDE_CONTENT_ROLES } from '@/rules/WIDE_CONTENT_ROLES.js'

/**
 * Content that scrolls sideways by design: code, a table, a tab strip or a
 * toolbar between the text and its frame, or a frame that is a strip of links.
 * Links to pages are no `tablist`, so such a strip is told by its layout;
 * a word that spills out of its own link there is still a defect.
 */
export const scrollsOnPurpose = (
  element: ElementBox,
  frame: ElementBox,
  elements: ElementBox[],
): boolean => {
  if (isLinkStrip(frame, elements) && staysInLink(element, elements))
    return true
  const chain = [element, ...ancestorsOf(element, elements)]
  return chain
    .slice(0, chain.indexOf(frame) + 1)
    .some(
      (box) =>
        CODE_TAGS.has(box.tag) ||
        box.tag === 'table' ||
        WIDE_CONTENT_ROLES.has(box.role),
    )
}
