import type { ElementBox } from '@/model/ElementBox.js'
import { ancestorsOf } from '@/rules/ancestorsOf.js'

/** Whether a box is part of a field's label. */
export const insideLabel = (box: ElementBox, elements: ElementBox[]): boolean =>
  ancestorsOf(box, elements).some(({ tag }) => tag === 'label')
