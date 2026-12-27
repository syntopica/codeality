import { MIN_HUE_STEP } from '@/rules/MIN_HUE_STEP.js'

/** The hues, in degrees, that lie at least a step apart from every one kept before them. */
export const distinctHues = (hues: number[]): number[] => {
  const kept: number[] = []
  for (const hue of hues) {
    const isNew = kept.every((other) => {
      const distance = Math.abs(hue - other)
      return Math.min(distance, 360 - distance) >= MIN_HUE_STEP
    })
    if (isNew) kept.push(hue)
  }
  return kept
}
