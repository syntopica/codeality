/**
 * Runs in the page: the parts of the main region that screens of one kind
 * share. Names keep their first word only, so "New invoice" and "New estimate"
 * read the same.
 */
export const SCREEN_PARTS = `(main) => {
  const none = { toolbar: null, checkboxes: null, headerHeight: null, tabStyle: null, primaryPlace: null }
  const region = document.querySelector(main)
  if (!region) return none
  const shown = (element) => element.checkVisibility({ visibilityProperty: true }) && element.getClientRects().length > 0
  const all = (scope, selector) => [...scope.querySelectorAll(selector)].filter(shown)
  const lists = all(region, 'table, [role="grid"], [role="treegrid"], [role="table"], ul:not(nav ul), ol:not(nav ol)')
  const list = lists.find(
    (found) => found.querySelectorAll('tbody tr, [role="row"], li').length > 1,
  )
  const nameOf = (element) =>
    (element.getAttribute('aria-label') || element.innerText || element.getAttribute('placeholder') || element.value || '')
      .replace(/\\d+/g, '').trim().toLowerCase().split(/\\s+/)[0] || ''
  const kindOf = (element) => {
    if (element.matches('input[type="search"], [role="searchbox"]') || /search|buscar/i.test(element.getAttribute('placeholder') || '')) return 'search'
    if (element.matches('select, [role="combobox"]')) return 'select'
    if (element.matches('input[type="checkbox"]')) return 'checkbox'
    if (element.matches('input:not([type="button"]):not([type="submit"])')) return 'field'
    return (element.matches('a[href]') ? 'link ' : 'button ') + nameOf(element)
  }
  const controls = list
    ? all(region, 'button, a[href], input:not([type="hidden"]), select, [role="button"], [role="combobox"], [role="searchbox"]').filter(
        (element) =>
          !list.contains(element) &&
          !element.closest('nav, [role="tablist"], [role="tab"]') &&
          list.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_PRECEDING,
      )
    : []
  const place = (element) => element.getBoundingClientRect()
  controls.sort((a, b) =>
    Math.abs(place(a).top + place(a).height / 2 - place(b).top - place(b).height / 2) > 16
      ? place(a).top - place(b).top
      : place(a).left - place(b).left,
  )
  const heading = all(region, 'h1')[0]
  const wrapper = heading && (heading.closest('header') || heading.parentElement)
  // A block that also holds a list is the page, however few rows the list has.
  const header = wrapper && (wrapper === region || lists.some((found) => wrapper.contains(found)) ? heading : wrapper)
  const tab = all(region, '[role="tablist"] [role="tab"][aria-selected="true"]')[0]
  let tabStyle = null
  if (tab) {
    const style = getComputedStyle(tab)
    const filled = !['rgba(0, 0, 0, 0)', 'transparent'].includes(style.backgroundColor)
    if (filled) tabStyle = parseFloat(style.borderTopLeftRadius) >= place(tab).height / 2 ? 'pill' : 'filled'
    else tabStyle = parseFloat(style.borderBottomWidth) > 0 || style.boxShadow !== 'none' ? 'underline' : 'plain'
  }
  // A canvas pixel reads any CSS colour, oklch() and lab() included, as sRGB bytes.
  const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  const pixelOf = (colour) => {
    canvas.clearRect(0, 0, 1, 1)
    canvas.fillStyle = colour
    canvas.fillRect(0, 0, 1, 1)
    return canvas.getImageData(0, 0, 1, 1).data
  }
  const primary = all(region, 'button, a[href], input[type="submit"], [role="button"]').find((element) => {
    if (list?.contains(element)) return false
    const [r, g, b, alpha] = pixelOf(getComputedStyle(element).backgroundColor)
    return alpha > 127 && (Math.max(r, g, b) - Math.min(r, g, b) > 60 || 0.299 * r + 0.587 * g + 0.114 * b < 70)
  })
  let primaryPlace = null
  if (primary) {
    const box = place(primary)
    const frame = place(region)
    const third = Math.min(2, Math.max(0, Math.floor(((box.left + box.width / 2 - frame.left) / frame.width) * 3)))
    primaryPlace = ['left', 'centre', 'right'][third] + (header?.contains(primary) ? ' in the header' : ' outside the header')
  }
  return {
    toolbar: controls.length ? controls.map(kindOf).join(', ') : null,
    checkboxes: list ? (all(list, 'tbody input[type="checkbox"], [role="row"] input[type="checkbox"], li input[type="checkbox"], [role="row"] [role="checkbox"]').length ? 'present' : 'absent') : null,
    headerHeight: header ? Math.round(place(header).height) : null,
    tabStyle,
    primaryPlace,
  }
}`
