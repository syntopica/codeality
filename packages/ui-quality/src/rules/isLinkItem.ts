import type { ElementBox } from '@/model/ElementBox.js'
import { childrenIndexOf } from '@/rules/childrenIndexOf.js'

/** A link or button, or a wrapper such as a list item that holds nothing else. */
export const isLinkItem = (
  box: ElementBox,
  elements: ElementBox[],
): boolean => {
  if (box.tappable) return true
  const children = childrenIndexOf(elements).get(box.id) ?? []
  return (
    box.text === '' &&
    children.length > 0 &&
    children.every((child) => isLinkItem(child, elements))
  )
}
