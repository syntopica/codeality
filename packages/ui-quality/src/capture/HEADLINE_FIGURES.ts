/**
 * Runs in the page: the figures of the main region set larger than its text,
 * largest first, each named by the text of its panel. An empty box in that
 * size counts as a figure that did not fill in, unless it draws something (an
 * icon, a spinner, a chart) or its panel shows a figure elsewhere: a line that
 * is one, so neither a caption ("last 30 days") nor a signed change ("+5%").
 */
export const HEADLINE_FIGURES = `(mainSelector) => {
  const main = document.querySelector(mainSelector) ?? document.body
  const large = Math.max(20, parseFloat(getComputedStyle(document.body).fontSize) * 1.4)
  const figure = /^([-+]?\\s?\\p{Sc}?\\s?[-+]?\\d[\\d.,\\s]*\\s?(%|\\p{Sc}|[A-Za-z]{1,3})?|[-\\u2013\\u2014]+|n\\/a|)$/iu
  const text = (element) => (element.innerText || '').trim()
  const draws = (element) => {
    if (element.matches('canvas, video, iframe, object, embed, progress, meter, svg, [role="img"], [role="progressbar"], [aria-hidden="true"]')) return true
    const style = getComputedStyle(element)
    return style.animationName !== 'none' || style.backgroundImage !== 'none' ||
      !['rgba(0, 0, 0, 0)', 'transparent'].includes(style.backgroundColor) ||
      ['::before', '::after'].some((pseudo) => !['none', 'normal'].includes(getComputedStyle(element, pseudo).content))
  }
  const panelOf = (element) => {
    for (let box = element.parentElement; box && box !== main; box = box.parentElement) {
      const line = text(box).split('\\n').map((part) => part.trim()).find((part) => part && part !== text(element) && !figure.test(part))
      if (line) return { label: line, box }
    }
    return { label: '' }
  }
  const filled = ({ label, box }) =>
    text(box).split('\\n').some((part) => /^[^-+\\u2212]*\\d/.test(part) && figure.test(part.trim()))
  return [...main.querySelectorAll('*')]
    .filter((element) => !element.children.length && element.checkVisibility({ visibilityProperty: true }) && !element.matches('input, select, textarea, img, br, hr, svg *'))
    .map((element) => ({ element, size: parseFloat(getComputedStyle(element).fontSize), value: text(element) }))
    .filter(({ size, value }) => size >= large && figure.test(value))
    .sort((a, b) => b.size - a.size)
    .filter(({ element, value }) => value || !draws(element))
    .map(({ element, value }) => ({ ...panelOf(element), value }))
    .filter((found) => found.label && (found.value || !filled(found)))
    .map(({ label, value }) => ({ label, blank: !/[1-9]/.test(value) }))
    .slice(0, 6)
}`
