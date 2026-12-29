import type { ElementBox } from '@/model/ElementBox.js'

/** Two texts styled as different things, as a name and its description are. */
export const looksDifferent = (one: ElementBox, other: ElementBox): boolean =>
  one.tag !== other.tag ||
  one.fontSize !== other.fontSize ||
  one.fontWeight !== other.fontWeight ||
  one.color?.join() !== other.color?.join()
