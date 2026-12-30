import type { PdfText } from '@/pdf/PdfText.js'

/**
 * The left edge a run misses by a few points: one that three or more others
 * share. A run that shares its own left edge is a column of its own, and one
 * that lines up by its right edge or its centre with another is set that way on
 * purpose.
 */
export const driftedFrom = (run: PdfText, texts: PdfText[]): number | null => {
  const others = texts.filter((other) => other !== run)
  const sharing = (left: number): number =>
    texts.filter((other) => Math.abs(other.left - left) <= 0.5).length
  if (sharing(run.left) >= 2) return null
  const aligned = others.some(
    (other) =>
      Math.abs(other.right - run.right) <= 1 ||
      Math.abs(other.left + other.right - run.left - run.right) <= 2,
  )
  if (aligned) return null
  const column = others.find(
    (other) =>
      Math.abs(other.left - run.left) > 0.5 &&
      Math.abs(other.left - run.left) <= 4 &&
      sharing(other.left) >= 3,
  )
  return column?.left ?? null
}
