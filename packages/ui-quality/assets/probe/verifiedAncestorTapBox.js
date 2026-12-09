/** Confirm a connected rectangle actually belongs to the link in viewport coordinates. */
export const verifiedAncestorTapBox = (
  element,
  rect,
  [left, top, width, height],
) => {
  const x = Math.max(left, 0)
  const y = Math.max(top, 0)
  const right = Math.min(left + width, document.documentElement.clientWidth)
  const bottom = Math.min(top + height, document.documentElement.clientHeight)
  if (
    Math.max(x, rect.left) >= Math.min(right, rect.right) ||
    Math.max(y, rect.top) >= Math.min(bottom, rect.bottom) ||
    right - x <= 2 ||
    bottom - y <= 2
  )
    return null
  for (const hitX of [x + 1, (x + right) / 2, right - 1]) {
    for (const hitY of [y + 1, (y + bottom) / 2, bottom - 1]) {
      if (!element.contains(document.elementFromPoint(hitX, hitY))) return null
    }
  }
  return [x, y, right - x, bottom - y]
}
