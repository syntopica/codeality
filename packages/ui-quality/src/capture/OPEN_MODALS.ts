import { OPEN_DIALOG } from '@/capture/OPEN_DIALOG.js'

/**
 * The dialogs on screen that take the page away from its reader. One declared
 * modal says so. Several libraries declare only the role, so when none is
 * declared a dialog counts if a backdrop holding no text but the dialog's own
 * or another dialog is what a click anywhere around it lands on. A cookie banner or a chat widget
 * leaves the page usable and does not have to close with Escape. An expression
 * source, because this package compiles without the DOM library.
 */
export const OPEN_MODALS = `(() => {
  const dialogs = [...document.querySelectorAll(${JSON.stringify(OPEN_DIALOG)})].filter((e) =>
    e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }))
  const declared = dialogs.filter((e) => e.matches('dialog:modal, [aria-modal="true"]'))
  if (declared.length > 0) return declared
  const covers = (element) => {
    const rect = element.getBoundingClientRect()
    return rect.width * rect.height >= innerWidth * innerHeight * 0.9
  }
  const isBackdrop = (element, dialog) =>
    ['fixed', 'absolute'].includes(getComputedStyle(element).position) && covers(element) &&
    element.textContent.trim() === (element.contains(dialog) ? dialog.textContent.trim() : '')
  const share = [0.02, 0.25, 0.5, 0.75, 0.98]
  const points = share.flatMap((x) => share.map((y) => [innerWidth * x, innerHeight * y]))
  return dialogs.filter((dialog) => {
    const { left: x, top: y, right, bottom } = dialog.getBoundingClientRect()
    const middle = (from, to, size) =>
      (Math.min(Math.max(from, 0), size - 1) + Math.min(Math.max(to, 0), size - 1)) / 2
    if (!dialog.contains(document.elementFromPoint(middle(x, right, innerWidth), middle(y, bottom, innerHeight)))) return false
    return points.every(([left, top]) => {
      const hit = document.elementFromPoint(left, top)
      if (dialogs.some((e) => e.contains(hit))) return true
      for (let element = hit; element; element = element.parentElement)
        if (isBackdrop(element, dialog)) return true
      return false
    })
  })
})()`
