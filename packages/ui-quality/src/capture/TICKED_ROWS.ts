/**
 * Runs in the page: for each of the first `count` marked row checkboxes, the
 * values its row could be known by and the texts of its cells.
 */
export const TICKED_ROWS = `(count) =>
  [...document.querySelectorAll('[data-codeality-row-check]')].slice(0, count).map((box) => {
    const row = box.closest('tr, [role="row"], li') || box.parentElement
    const keys = {}
    const add = (kind, value) => {
      const text = (value || '').trim()
      if (text && text !== 'on' && !keys[kind]) keys[kind] = text
    }
    add('value', box.getAttribute('value'))
    for (const name of ['data-id', 'data-row-id', 'data-row-key', 'data-key'])
      add(name, box.getAttribute(name) || row.getAttribute(name))
    add('box-id', box.id)
    add('row-id', row.id)
    add('link', row.querySelector('a[href]')?.getAttribute('href').split(/[?#]/)[0].split('/').filter(Boolean).pop())
    const cells = row.querySelectorAll('td, th, [role="cell"], [role="gridcell"]')
    const texts = [...(cells.length ? cells : [row])].map((cell) => cell.innerText.trim()).filter((text) => text.length > 1)
    texts.forEach((text, index) => {
      if (/\\d/.test(text) && !/\\s/.test(text)) add('cell' + index, text)
    })
    return { keys, texts }
  })`
