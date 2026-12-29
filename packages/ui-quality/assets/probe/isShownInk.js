// What shows by itself: text of its own, media or a control, in a box a
// person can see.
const INK = 'img, svg, video, canvas, iframe, input, select, textarea, button'

export const isShownInk = (element) => {
  const rect = element.getBoundingClientRect()
  return (
    rect.width > 1 &&
    rect.height > 1 &&
    element.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) &&
    (element.matches(INK) ||
      [...element.childNodes].some(
        (node) =>
          node.nodeType === Node.TEXT_NODE && node.textContent.trim() !== '',
      ))
  )
}
