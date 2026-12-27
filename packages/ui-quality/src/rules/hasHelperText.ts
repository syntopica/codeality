import type { ElementBox } from '@/model/ElementBox.js'
import type { FieldGroup } from '@/rules/FieldGroup.js'
import { MAX_HELPER_DISTANCE } from '@/rules/MAX_HELPER_DISTANCE.js'
import { overlapsHorizontally } from '@/rules/overlapsHorizontally.js'

/** Whether one of the texts sits between the label and its field, or right under the field. */
export const hasHelperText = (
  { label, control }: FieldGroup,
  texts: ElementBox[],
): boolean => {
  const bottom = control.y + control.height
  return texts.some(
    (text) =>
      overlapsHorizontally(text, control) &&
      ((text.y >= label.y + label.height - 1 &&
        text.y + text.height <= control.y + 1) ||
        (text.y >= bottom - 1 && text.y <= bottom + MAX_HELPER_DISTANCE)),
  )
}
