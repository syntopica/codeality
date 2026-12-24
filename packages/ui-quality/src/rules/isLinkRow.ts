import type { ElementBox } from '@/model/ElementBox.js'
import { isLinkItem } from '@/rules/isLinkItem.js'
import { sharesRow } from '@/rules/sharesRow.js'

/** Two or more links or buttons, and nothing else, kept side by side in one row that does not wrap. */
export const isLinkRow = (
  box: ElementBox,
  items: ElementBox[],
  elements: ElementBox[],
): boolean =>
  box.text === '' &&
  box.flexWrap === 'nowrap' &&
  items.length > 1 &&
  items.every(
    (item) =>
      isLinkItem(item, elements) &&
      items.every((other) => sharesRow(item, other)),
  )
