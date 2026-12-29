/**
 * What the open dialog, or else the main region, shows right now: its lines of
 * text, and whether it paints nothing at all, with no skeleton or spinner in it
 * or loading beside it.
 */
export const PAINTED_STATE = `(main) => {
  const dialogs = [...document.querySelectorAll('dialog[open], [role="dialog"], [aria-modal="true"]')]
  const region = dialogs.filter((box) => box.checkVisibility()).pop() || document.querySelector(main)
  const lines = region ? region.innerText.split('\\n').map((line) => line.trim()).filter(Boolean) : []
  const paints = (element) => {
    const box = element.getBoundingClientRect()
    if (box.width < 8 || box.height < 8 || !element.checkVisibility({ checkVisibilityCSS: true })) return false
    if (element.matches('img, svg, canvas, video, iframe, input, progress, [role="progressbar"], [aria-busy="true"]')) return true
    if (element.firstElementChild) return false
    const style = getComputedStyle(element)
    return (
      !['rgba(0, 0, 0, 0)', 'transparent'].includes(style.backgroundColor) ||
      style.backgroundImage !== 'none' ||
      style.borderTopStyle !== 'none' ||
      style.animationName !== 'none' ||
      ['::before', '::after'].some((pseudo) => getComputedStyle(element, pseudo).content !== 'none')
    )
  }
  const paintsIn = (root) => [...root.querySelectorAll('*')].some(paints)
  // Before the main region exists, the whole document is what the user sees.
  if (!region) return { lines, blank: document.body.innerText.trim() === '' && !paintsIn(document.body) }
  // A full-page loader often sits beside an empty main region. App chrome does
  // not count: a blinking badge there says nothing about the data.
  const loads = () =>
    [...document.querySelectorAll('progress, [role="progressbar"], [aria-busy="true"], svg:has(animate, animateTransform)')].some(paints) ||
    document.getAnimations().some(({ effect }) => {
      const target = effect?.target
      return (
        target && effect.getComputedTiming().iterations === Infinity &&
        target.getBoundingClientRect().width > 0 && target.checkVisibility({ checkVisibilityCSS: true }) &&
        !target.closest('header, nav, aside, [role="banner"], [role="navigation"]')
      )
    })
  return {
    lines,
    blank: lines.length === 0 && !region.closest('[aria-busy="true"]') && !paintsIn(region) && !loads(),
  }
}`
