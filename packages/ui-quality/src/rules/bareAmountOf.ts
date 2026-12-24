import type { ElementBox } from '@/model/ElementBox.js'
import { DECIMAL_AMOUNT_TEXT } from '@/rules/DECIMAL_AMOUNT_TEXT.js'
import { descendantsOf } from '@/rules/descendantsOf.js'
import { hasUnitBeside } from '@/rules/hasUnitBeside.js'

/** The first amount in a row with no unit in its text or beside it; null without one. */
export const bareAmountOf = (
  row: ElementBox,
  elements: ElementBox[],
): ElementBox | null => {
  const boxes = [row, ...descendantsOf(row, elements)]
  return (
    boxes.find(
      (box) => DECIMAL_AMOUNT_TEXT.test(box.text) && !hasUnitBeside(box, boxes),
    ) ?? null
  )
}
