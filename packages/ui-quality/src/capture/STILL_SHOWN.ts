/** Runs in the page: whether an element that can be seen still holds `line`. */
export const STILL_SHOWN = `(line) =>
  [...document.body.querySelectorAll('*')].some(
    (element) =>
      element.checkVisibility({ visibilityProperty: true, opacityProperty: true }) &&
      (element.innerText || '').includes(line),
  )`
