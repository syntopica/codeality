/**
 * Runs in the page: the names of the enabled buttons it shows, each marked so
 * it can be pressed. Links navigate and are left alone.
 */
export const BAR_ACTIONS = `() => {
  const names = []
  for (const element of document.querySelectorAll('button, input[type="button"], input[type="submit"], [role="button"]')) {
    element.removeAttribute('data-codeality-bar')
    if (element.matches(':disabled, [aria-disabled="true"]') || element.closest('[inert], [aria-hidden="true"]')) continue
    if (!element.checkVisibility({ visibilityProperty: true }) || !element.getClientRects().length) continue
    const name = (element.getAttribute('aria-label') || element.innerText || element.value || element.getAttribute('title') || '').replace(/\\s+/g, ' ').trim()
    if (!name) continue
    element.setAttribute('data-codeality-bar', String(names.length))
    names.push(name)
  }
  return names
}`
