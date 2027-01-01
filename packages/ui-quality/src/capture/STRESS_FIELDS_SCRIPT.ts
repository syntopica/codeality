/** Browser fragment for explicit text leaves, independent of automatic row discovery. */
export const STRESS_FIELDS_SCRIPT = `for (const field of region.querySelectorAll('[data-ui-stress]')) {
  if (!field.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || field.children.length || field.isContentEditable || field.closest(SKIP + ', input, [hidden], [role="button"], [role="textbox"]')) continue
  const kind = field.dataset.uiStress
  if (amount) {
    const node = field.firstChild
    if (kind !== 'amount' || field.childNodes.length !== 1 || node?.nodeType !== Node.TEXT_NODE || !AMOUNT.test(node.data)) continue
    const result = writeAmount(node)
    written ??= result
  } else if (kind === 'name' || kind === 'description') {
    if (kind === 'description' && stress === 'unbroken word') continue
    const long = kind === 'description' && stress === 'long name'
    field.textContent = long ? (value + '.\\n').repeat(100) : value
    written ??= long ? 'multiline description' : value
  }
}`
