import { isSameSibling } from '@/check/isSameSibling.js'
import type { SiblingReading } from '@/check/SiblingReading.js'

/** The reading most siblings agree with; on a tie, the first listed. */
export const usualSibling = (
  readings: SiblingReading[],
  tolerance: number,
): SiblingReading | undefined => {
  const agreeing = (reading: SiblingReading): number =>
    readings.filter((other) => isSameSibling(reading, other, tolerance)).length
  return readings.toSorted((a, b) => agreeing(b) - agreeing(a))[0]
}
