import type { ElementBox } from '@/model/ElementBox.js'

/**
 * Whether some icons are filled and others outlined. A drawing that appears
 * both ways is one icon in two states (the stars of a rating), so it says
 * nothing about the set.
 */
export const mixesIconPaints = (icons: ElementBox[]): boolean => {
  const paintsByDrawing = new Map<string, Set<string>>()
  for (const { svgDigest, svgPaint } of icons) {
    if (svgPaint === '') continue
    const paints = paintsByDrawing.get(svgDigest) ?? new Set()
    paintsByDrawing.set(svgDigest, paints.add(svgPaint))
  }
  const fixed = [...paintsByDrawing.values()].filter(
    (paints) => paints.size === 1,
  )
  return new Set(fixed.flatMap((paints) => [...paints])).size > 1
}
