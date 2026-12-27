import type { ElementBox } from '@/model/ElementBox.js'
import { ON_OFF_CAPTION } from '@/rules/ON_OFF_CAPTION.js'

/** Which on and off control an element is, or null when it is none. */
export const toggleKindOf = (box: ElementBox): string | null => {
  if (box.role === 'switch') return 'switch'
  if (box.role === 'checkbox' || box.inputType === 'checkbox') return 'checkbox'
  if (
    (box.tag === 'button' || box.role === 'radio') &&
    ON_OFF_CAPTION.test(box.text)
  )
    return 'pair of buttons'
  return null
}
