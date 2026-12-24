import type { ElementBox } from '@/model/ElementBox.js'
import { hasLooseUnit } from '@/rules/hasLooseUnit.js'

/**
 * Whether a unit in another element (`<span>€</span><span>4,20</span>`, or the
 * row's own text around `<b>4,20</b> €`) is printed on the figure's line,
 * within one letter height of it.
 */
export const hasUnitBeside = (figure: ElementBox, row: ElementBox[]): boolean =>
  row.some(
    (box) =>
      hasLooseUnit(box.text) &&
      box.y < figure.y + figure.height &&
      figure.y < box.y + box.height &&
      Math.max(
        box.textLeft - figure.textRight,
        figure.textLeft - box.textRight,
      ) <= figure.fontSize,
  )
