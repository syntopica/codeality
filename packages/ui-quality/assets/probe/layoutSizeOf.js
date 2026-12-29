/** The size of a box as laid out, whatever transform an animation has it at. */
export const layoutSizeOf = (element) => {
  if (element instanceof HTMLElement)
    return [element.offsetWidth, element.offsetHeight]
  // A shape inside an svg: its own box in the parent's scale.
  if (element.ownerSVGElement) {
    // A gradient stop and the like draw no box of their own.
    if (!element.getBBox) return [0, 0]
    const box = element.getBBox()
    // A clip path or pattern has no matrix, and neither does a hidden svg.
    const { a, b, c, d } =
      element.parentNode.getCTM?.() ?? element.ownerSVGElement.createSVGMatrix()
    return [box.width * Math.hypot(a, b), box.height * Math.hypot(c, d)]
  }
  const style = getComputedStyle(element)
  return [parseFloat(style.width), parseFloat(style.height)]
}
