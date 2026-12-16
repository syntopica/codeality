import type { ElementBox } from '@/model/ElementBox.js'

/** The children index of each snapshot read so far; an entry goes with its snapshot. */
export const CHILDREN_INDEXES = new WeakMap<
  ElementBox[],
  Map<number, ElementBox[]>
>()
