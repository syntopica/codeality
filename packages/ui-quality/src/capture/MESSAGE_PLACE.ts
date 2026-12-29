/**
 * Runs in the page: where the deepest shown element holding `line` sits.
 * Null for a field's validation message, which stays beside its field.
 */
export const MESSAGE_PLACE = `(line, button) => {
  const holds = (element) => element.checkVisibility({ visibilityProperty: true }) && (element.innerText || '').includes(line)
  const message = [...document.body.querySelectorAll('*')].find((element) => holds(element) && ![...element.children].some(holds))
  if (!message) return null
  const fields = [...document.querySelectorAll('input, select, textarea')]
  const describes = (field) =>
    ((field.getAttribute('aria-describedby') || '') + ' ' + (field.getAttribute('aria-errormessage') || ''))
      .split(/\\s+/)
      .some((id) => id && document.getElementById(id)?.contains(message))
  const invalid = (element) => element?.matches?.('[aria-invalid="true"], :user-invalid')
  if (fields.some(describes) || invalid(message.previousElementSibling)) return null
  if (message.closest('[role="alertdialog"]')) return 'a dialog'
  for (let box = message; box && box !== document.body; box = box.parentElement)
    if (getComputedStyle(box).position === 'fixed' && !box.matches('dialog, [role="dialog"], [aria-modal="true"]'))
      return 'a toast'
  const rect = message.getBoundingClientRect()
  const gap = Math.max(rect.top - button.y - button.height, button.y - rect.bottom)
  const across = rect.right > button.x - 240 && rect.left < button.x + button.width + 240
  return gap < 96 && across ? 'beside the button' : 'a banner'
}`
