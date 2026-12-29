import type { ElementBox } from '@/model/ElementBox.js'
import { clipsOverflow } from '@/rules/clipsOverflow.js'
import { hasEllipsizedText } from '@/rules/hasEllipsizedText.js'
import { isDataValue } from '@/rules/isDataValue.js'
import { isLineClamped } from '@/rules/isLineClamped.js'
import { rowTexts } from '@/rules/rowTexts.js'

/** The date, amount or document number the box cuts with an ellipsis. */
export const truncatedValueOf = (
  element: ElementBox,
  elements: ElementBox[],
): string | null => {
  if (
    !hasEllipsizedText(element) ||
    !(isLineClamped(element) || clipsOverflow(element))
  )
    return null
  const value = rowTexts(element, elements)
    .map(({ text }) => text)
    .join(' ')
  return isDataValue(value) ? value : null
}
