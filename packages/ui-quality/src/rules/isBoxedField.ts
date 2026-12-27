import type { ElementBox } from '@/model/ElementBox.js'
import { isBoxedControl } from '@/rules/isBoxedControl.js'

/** A text field or select drawn as a box. */
export const isBoxedField = (box: ElementBox): boolean =>
  (box.isTextEntry || box.tag === 'select') && isBoxedControl(box)
