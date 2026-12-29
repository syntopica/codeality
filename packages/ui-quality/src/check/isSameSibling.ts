import type { SiblingReading } from '@/check/SiblingReading.js'

export const isSameSibling = (
  { value }: SiblingReading,
  other: SiblingReading,
  tolerance: number,
): boolean =>
  typeof value === 'number'
    ? Math.abs(value - Number(other.value)) <= tolerance
    : value === other.value
