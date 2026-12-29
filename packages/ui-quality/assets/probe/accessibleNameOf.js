const textWithoutAriaHidden = (element) => {
  const copy = element.cloneNode(true)
  for (const node of copy.querySelectorAll('[aria-hidden="true"]'))
    node.remove()
  return copy.textContent
}

/** A control's name as a screen reader says it: aria-labelledby, aria-label, its text (the screen-reader-only one too), then title. */
export const accessibleNameOf = (element) => {
  const labelledBy = (element.getAttribute('aria-labelledby') ?? '')
    .split(/\s+/)
    .map((id) => document.getElementById(id)?.textContent ?? '')
    .join(' ')
  const names = [
    labelledBy,
    element.getAttribute('aria-label') ?? '',
    textWithoutAriaHidden(element),
    element.getAttribute('title') ?? '',
  ]
  const name = names
    .map((text) => text.replace(/\s+/g, ' ').trim())
    .find(Boolean)
  return (name ?? '').slice(0, 80)
}
