const SHAPES = 'path, circle, rect, ellipse, line, polyline, polygon, text'
const NEVER_DRAWN = 'defs, clipPath, mask, symbol, pattern, marker'

/**
 * The colours an svg's shapes are painted with, fill and stroke: empty when it
 * has no shape of its own, null when one paints with a gradient or a pattern.
 */
export const svgColorsOf = (element, toRgba) => {
  if (element.tagName.toLowerCase() !== 'svg') return []
  const colors = new Map()
  for (const shape of element.querySelectorAll(SHAPES)) {
    if (shape.closest(NEVER_DRAWN)) continue
    const style = getComputedStyle(shape)
    for (const [paint, opacity] of [
      [style.fill, style.fillOpacity],
      [style.stroke, style.strokeOpacity],
    ]) {
      if (paint === 'none') continue
      const rgba = toRgba(paint)
      if (!rgba) return null
      const alpha = rgba[3] * Number(opacity) * Number(style.opacity)
      if (alpha === 0) continue
      const color = [...rgba.slice(0, 3), alpha]
      colors.set(color.join(), color)
    }
  }
  return [...colors.values()]
}
