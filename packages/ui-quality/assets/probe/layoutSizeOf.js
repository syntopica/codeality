/** The size of a box as laid out, whatever transform an animation has it at. */
export const layoutSizeOf = (element) => {
  if (element instanceof HTMLElement)
    return [element.offsetWidth, element.offsetHeight]
  // A shape inside an svg: its own box in the parent's scale.
  if (element.ownerSVGElement) {
    const box = element.getBBox()
    const { a, b, c, d } = element.parentNode.getCTM()
    return [box.width * Math.hypot(a, b), box.height * Math.hypot(c, d)]
  }
  const style = getComputedStyle(element)
  return [parseFloat(style.width), parseFloat(style.height)]
}
