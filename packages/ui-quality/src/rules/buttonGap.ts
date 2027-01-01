import type { ElementBox } from '@/model/ElementBox.js'

/** Measure facing edges only. Diagonal corners and intersecting boxes are separate concerns. */
export const buttonGap = (first: ElementBox, second: ElementBox): number => {
  const a = first.buttonRect ?? first
  const b = second.buttonRect ?? second
  const horizontal = Math.max(a.x, b.x) - Math.min(a.x + a.width, b.x + b.width)
  const vertical = Math.max(a.y, b.y) - Math.min(a.y + a.height, b.y + b.height)
  if (horizontal >= 0 && vertical < 0) return horizontal
  if (vertical >= 0 && horizontal < 0) return vertical
  return Infinity
}
