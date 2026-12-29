import type { ElementBox } from '@/model/ElementBox.js'

/** Whether two boxes cover the same horizontal stretch, to within a pixel. */
export const sameSpan = (
  one: Pick<ElementBox, 'x' | 'width'>,
  other: Pick<ElementBox, 'x' | 'width'>,
): boolean =>
  Math.abs(one.x - other.x) <= 1 && Math.abs(one.width - other.width) <= 1
