import type { ElementBox } from '@/model/ElementBox.js'
import { HAS_LETTER } from '@/rules/HAS_LETTER.js'

/** A button that names its action in words; a symbol such as × or ⋯ is an icon. */
export const isLabelledButton = (element: ElementBox): boolean =>
  (element.tag === 'button' || element.role === 'button') &&
  HAS_LETTER.test(element.text)
