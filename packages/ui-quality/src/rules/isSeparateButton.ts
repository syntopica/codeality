import type { ElementBox } from '@/model/ElementBox.js'
import { isButton } from '@/rules/isButton.js'

/** Include transparent buttons whose background appears only on hover. */
export const isSeparateButton = (element: ElementBox): boolean =>
  isButton(element) &&
  (!element.role || element.role === 'button') &&
  element.borderRadius > 0 &&
  element.position !== 'absolute' &&
  element.position !== 'fixed' &&
  Boolean(element.text || element.accessibleName || element.label)
