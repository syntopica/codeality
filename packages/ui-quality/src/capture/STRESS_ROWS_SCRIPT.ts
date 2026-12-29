/**
 * Writes one extreme value into the first row of every list in the main region
 * that has two or more, and says what it wrote, or null when no row had such a
 * value. A name goes over the row's longest word text, an amount over every
 * figure with a currency, decimals or thousands.
 */
export const STRESS_ROWS_SCRIPT = `(main, value, amount) => {
  const region = document.querySelector(main)
  if (!region) return null
  const AMOUNT = /^\\s*[-+\\u2212]?\\s*(?:\\p{Sc}|[A-Z]{3})?\\s*[-+\\u2212]?(?:\\d{1,3}(?:[.,' \\u00a0]\\d{3})*|\\d+)(?:[.,]\\d{1,2})?\\s*(?:\\p{Sc}|[A-Z]{3})?\\s*$/u
  const MONEY = /\\p{Sc}|[A-Z]{3}|\\d[.,]\\d{2}(?!\\d)|\\d[.,]\\d{3}(?!\\d)/u
  const SKIP = 'th, [role="columnheader"], [role="rowheader"] button, button, select, textarea, label, svg, script, style'
  const lists = new Map()
  // shortcut: a grid of cards made of plain divs is not read; add it when one matters.
  for (const row of region.querySelectorAll('tbody tr, [role="row"], li')) {
    if (row.closest('nav, [role="navigation"], [role="menu"], [role="tablist"], [role="listbox"]')) continue
    if (row.querySelector('[role="columnheader"]')) continue
    const list = row.closest('table, [role="grid"], [role="treegrid"], [role="table"], ul, ol') || row.parentElement
    lists.set(list, [...(lists.get(list) || []), row])
  }
  let written = null
  for (const rows of lists.values()) {
    if (rows.length < 2) continue
    const walker = document.createTreeWalker(rows[0], NodeFilter.SHOW_TEXT)
    const texts = []
    while (walker.nextNode()) {
      const node = walker.currentNode
      const parent = node.parentElement
      if (!node.data.trim() || parent.closest(SKIP) || !parent.getClientRects().length) continue
      texts.push(node)
    }
    if (amount) {
      for (const node of texts.filter((text) => AMOUNT.test(text.data) && MONEY.test(text.data))) {
        const sign = value.startsWith('-') ? '-' : ''
        node.data = sign + node.data.replace(/[-+\\u2212]/g, '').replace(/\\d(?:[\\d.,' \\u00a0]*\\d)?/, value.slice(sign.length))
        written = written ?? node.data.trim()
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
