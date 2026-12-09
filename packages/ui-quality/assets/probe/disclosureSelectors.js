import { DISCLOSURE_BUTTONS } from '../../src/capture/DISCLOSURE_BUTTONS.js'

/** Stable selectors for independent, collapsed disclosures in the configured main region. */
export const disclosureSelectors = (main) => {
  const selectors = []
  if (!main) return selectors
  for (const button of main.querySelectorAll(
    DISCLOSURE_BUTTONS + '[aria-expanded="false"]',
  )) {
    if (
      !button.checkVisibility({
        visibilityProperty: true,
        opacityProperty: true,
      })
    )
      continue
    const bounds = button.getBoundingClientRect()
    if (!bounds.width || !bounds.height) continue
    const controls = button.getAttribute('aria-controls')
    if (!controls.trim()) continue
    const id = button.id ? '#' + CSS.escape(button.id) : ''
    const selector =
      button.localName + id + '[aria-controls=' + CSS.escape(controls) + ']'
    if (main.querySelectorAll(selector).length !== 1) continue
    selectors.push(selector)
    if (selectors.length === 4) break
  }
  return selectors
}
