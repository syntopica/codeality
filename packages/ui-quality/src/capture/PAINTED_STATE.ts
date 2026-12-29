/**
 * What the open dialog, or else the main region, shows right now: its lines of
 * text, and whether it paints nothing at all, not even a skeleton or spinner.
 */
export const PAINTED_STATE = `(main) => {
  const dialogs = [...document.querySelectorAll('dialog[open], [role="dialog"], [aria-modal="true"]')]
  const region = dialogs.filter((box) => box.checkVisibility()).pop() || document.querySelector(main)
  if (!region) return { lines: [], blank: true }
  const lines = region.innerText.split('\\n').map((line) => line.trim()).filter(Boolean)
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
  return {
    lines,
    blank: lines.length === 0 && !region.matches('[aria-busy="true"]') && ![...region.querySelectorAll('*')].some(paints),
  }
}`
