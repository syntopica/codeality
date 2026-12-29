/**
 * Marks the first checkbox of every body row of the first list in the main
 * region that has two or more, and says how many there are and whether one is
 * already ticked. Switches, disabled boxes and boxes not rendered are left
 * out, as are header rows, whose box ticks everything.
 */
export const MARK_ROW_CHECKBOXES = `(main) => {
  const MARK = 'data-codeality-row-check'
  document.querySelectorAll('[' + MARK + ']').forEach((box) => box.removeAttribute(MARK))
  const region = document.querySelector(main)
  if (!region || region.closest('[aria-hidden="true"], [inert]')) return { count: 0, ticked: false }
  const lists = new Map()
  for (const row of region.querySelectorAll('tbody tr, [role="row"], li')) {
    if (row.querySelector('[role="columnheader"]')) continue
    const box = [...row.querySelectorAll('input[type="checkbox"], [role="checkbox"]')].find(
      (element) =>
        element.getAttribute('role') !== 'switch' &&
        !element.matches(':disabled, [aria-disabled="true"]') &&
        element.getClientRects().length > 0,
    )
    if (!box) continue
    const list = row.closest('table, [role="grid"], [role="treegrid"], [role="table"], ul, ol') || row.parentElement
    lists.set(list, [...(lists.get(list) || []), box])
  }
  const boxes = [...lists.values()].find((found) => found.length > 1) || []
  boxes.forEach((box) => box.setAttribute(MARK, ''))
  return {
    count: boxes.length,
    ticked: boxes.some((box) => box.checked === true || box.getAttribute('aria-checked') === 'true'),
  }
}`
