import { AMOUNT_PATTERN } from '@/capture/AMOUNT_PATTERN.js'
import { STRESS_FIELDS_SCRIPT } from '@/capture/STRESS_FIELDS_SCRIPT.js'
import { WRITE_AMOUNT_SCRIPT } from '@/capture/WRITE_AMOUNT_SCRIPT.js'

/**
 * Writes one extreme value into the first row of every list in the main region
 * that has two or more and into marked detail fields, or null without such a
 * value. A name goes over the row's longest word text, an amount over every
 * figure with a currency, decimals or thousands.
 */
export const STRESS_ROWS_SCRIPT = `(main, value, amount, stress) => {
  const region = document.querySelector(main)
  if (!region) return null
  const AMOUNT = ${String(AMOUNT_PATTERN)}
  const MONEY = /\\p{Sc}|[A-Z]{3}|\\d[.,]\\d{2}(?!\\d)|\\d[.,]\\d{3}(?!\\d)/u
  const SKIP = 'th, [role="columnheader"], [role="rowheader"] button, button, select, textarea, label, svg, script, style'
  const writeAmount = ${WRITE_AMOUNT_SCRIPT}
  const lists = new Map()
  for (const row of region.querySelectorAll('tbody tr, [role="row"], li')) {
    if (row.closest('nav, [role="navigation"], [role="menu"], [role="tablist"], [role="listbox"]')) continue
    if (row.querySelector('[role="columnheader"]')) continue
    const list = row.closest('table, [role="grid"], [role="treegrid"], [role="table"], ul, ol') || row.parentElement
    lists.set(list, [...(lists.get(list) || []), row])
  }
  let written = null
  ${STRESS_FIELDS_SCRIPT}
  for (const rows of lists.values()) {
    if (rows.length < 2) continue
    const walker = document.createTreeWalker(rows[0], NodeFilter.SHOW_TEXT)
    const texts = []
    while (walker.nextNode()) {
      const node = walker.currentNode
      const parent = node.parentElement
      if (!node.data.trim() || parent.isContentEditable || parent.closest(SKIP + ', [data-ui-stress], [role="button"], [role="textbox"]') || !parent.getClientRects().length) continue
      texts.push(node)
    }
    if (amount) {
      for (const node of texts.filter((text) => AMOUNT.test(text.data) && MONEY.test(text.data))) {
        const result = writeAmount(node)
        written ??= result
      }
      continue
    }
    const names = texts.filter((text) => /\\p{L}{2}/u.test(text.data) && !AMOUNT.test(text.data))
    const name = names.sort((a, b) => b.data.trim().length - a.data.trim().length)[0]
    if (!name) continue
    name.data = value
    written = value
  }
  return written
}`
