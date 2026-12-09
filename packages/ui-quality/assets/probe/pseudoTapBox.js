import { verifiedAncestorTapBox } from './verifiedAncestorTapBox.js'

/** The hit rectangle of an absolute pseudo-element in its containing block. */
export const pseudoTapBox = (element, style, rect, pseudo) => {
  const extra = getComputedStyle(element, pseudo)
  if (
    extra.position !== 'absolute' ||
    extra.content === 'none' ||
    extra.pointerEvents === 'none' ||
    extra.visibility !== 'visible' ||
    extra.display === 'none'
  )
    return null

  // A static link can stretch across its positioned card. Static table cells
  // are offset parents too, but do not establish an absolute containing block.
  let container = element
  let containerStyle = style
  while (
    containerStyle.position === 'static' &&
    containerStyle.transform === 'none'
  ) {
    container = container.parentElement
    if (!container) return null
    containerStyle = getComputedStyle(container)
  }

  const bounds =
    container === element ? rect : container.getBoundingClientRect()
  const left =
    bounds.left +
    parseFloat(containerStyle.borderLeftWidth) -
    container.scrollLeft +
    parseFloat(extra.left)
  const top =
    bounds.top +
    parseFloat(containerStyle.borderTopWidth) -
    container.scrollTop +
    parseFloat(extra.top)
  const area = [left, top, parseFloat(extra.width), parseFloat(extra.height)]
  if (!area.every(Number.isFinite)) return null
  return container === element
    ? area
    : verifiedAncestorTapBox(element, rect, area)
}
