/**
 * Runs in the page: the named buttons, links and checkboxes it shows now, and
 * which may open a menu, marked so it can be clicked. An opener is never a
 * link, a field or what submits a form.
 */
export const LIST_ACTIONS = `() => {
  const found = []
  const selector = 'button, a[href], summary, input[type="checkbox"], input[type="button"], input[type="submit"], [role="button"], [role="link"], [role="checkbox"], [role="switch"], [role^="menuitem"]'
  let openers = 0
  for (const element of document.querySelectorAll(selector)) {
    element.removeAttribute('data-codeality-opener')
    const box = element.getBoundingClientRect()
    const shown = element.checkVisibility({ visibilityProperty: true }) && box.width > 0 && box.right > 0 && !element.closest('[inert], [aria-hidden="true"]')
    if (!shown) continue
    const labelledBy = (element.getAttribute('aria-labelledby') || '').split(' ').map((id) => document.getElementById(id)?.textContent || '').join(' ').trim()
    const name = (
      element.getAttribute('aria-label') ||
      labelledBy ||
      [...(element.labels || [])].map((label) => label.innerText).join(' ') ||
      element.innerText ||
      element.getAttribute('title') ||
      element.querySelector('img[alt]')?.getAttribute('alt') ||
      element.querySelector('svg title')?.textContent ||
      (element.matches('input[type="button"], input[type="submit"]') ? element.value : '') ||
      ''
    ).replace(/\\s+/g, ' ').trim()
    const opens =
      element.matches('summary, [aria-haspopup]:not([aria-haspopup="false"]), [aria-expanded="false"]') ||
      (element.matches('button, [role="button"]') && /(^|\\s)(menu|more|actions|options|menú|más|acciones|opciones)($|\\s)/i.test(name))
    const opener = opens && !element.matches('a[href], input, form button:not([type="button"])') ? openers++ : null
    if (opener !== null) element.dataset.codealityOpener = String(opener)
    let place = element.tagName
    for (let box = element.parentElement; box; box = box.parentElement) place = box.tagName + ' ' + place
    found.push({ name, opener, place })
  }
  return found
}`
