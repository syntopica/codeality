/**
 * Runs in the page with the main selector: finds the first list of four or
 * more like rows, up to 96px tall, that open as a whole (the row is a link or
 * a button, or one inside covers most of it), records how its second row
 * looks and returns where to put the pointer. Null when there is no such
 * list, or when the device has no pointer that hovers. A string, because this
 * package compiles without the DOM library.
 */
export const HOVER_SETUP_SCRIPT = `((selector) => {
  const main = document.querySelector(selector)
  if (!main || !matchMedia('(hover: hover)').matches) return null
  const TARGET = 'a[href], button, [role="button"], [role="link"]'
  const nameOf = (element) =>
    [element.tagName.toLowerCase(), ...element.classList].slice(0, 3).join('.')
  const opensWhole = (row) => {
    const box = row.getBoundingClientRect()
    if (box.height === 0 || box.height > 96 || box.width < 160) return false
    if (row.matches(TARGET)) return true
    const targets = [...row.querySelectorAll(TARGET)]
    if (targets.length !== 1) return false
    const inner = targets[0].getBoundingClientRect()
    return inner.width * inner.height >= box.width * box.height * 0.8
  }
  const rowsOf = (parent) => {
    const all = [...parent.children]
    const rows = all.filter((row) => nameOf(row) === nameOf(all[0]))
    if (rows.length < 4 || !rows.every(opensWhole)) return []
    const tops = rows.map((row) => row.getBoundingClientRect())
    return tops.every((box, at) => at === 0 || box.top >= tops[at - 1].bottom - 1)
      ? rows
      : []
  }
  const settle = () => {
    getComputedStyle(document.body).outlineStyle
    for (const animation of document.getAnimations()) {
      if (!(animation instanceof CSSTransition)) continue
      try { animation.finish() } catch (error) { void error }
    }
  }
  const PAINT = [
    'backgroundColor', 'backgroundImage', 'color', 'boxShadow', 'opacity',
    'borderTopColor', 'borderBottomColor', 'borderLeftColor', 'outlineStyle',
    'textDecorationLine', 'textDecorationColor', 'transform', 'filter', 'visibility', 'display',
  ]
  window.__uiqHoverLook = (row) => {
    settle()
    return [row, row.parentElement, ...row.querySelectorAll('*')].slice(0, 80)
      .flatMap((node) => ['', '::before', '::after'].map((part) => {
        const style = getComputedStyle(node, part || undefined)
        return PAINT.map((name) => style[name]).join('|')
      }))
      .join('||')
  }
  for (const parent of [main, ...main.querySelectorAll('*')]) {
    if (parent.children.length < 4) continue
    const row = rowsOf(parent)[1]
    if (!row || !row.checkVisibility()) continue
    row.scrollIntoView({ block: 'center', behavior: 'instant' })
    const box = row.getBoundingClientRect()
    const x = box.left + box.width / 2
    const y = box.top + box.height / 2
    if (!row.contains(document.elementFromPoint(x, y))) continue
    window.__uiqHoverRow = row
    window.__uiqHoverRest = window.__uiqHoverLook(row)
    return { x, y, subject: nameOf(parent) + ' > ' + nameOf(row) }
  }
  return null
})`
