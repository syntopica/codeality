import type { ElementBox } from '@/model/ElementBox.js'
import { BREADCRUMB_LABEL } from '@/rules/BREADCRUMB_LABEL.js'
import { descendantsOf } from '@/rules/descendantsOf.js'
import { isInTableRow } from '@/rules/isInTableRow.js'

/** The texts a breadcrumb landmark or a combobox picker shows, which tell a person where they are. A picker inside a row is that row's value, not the page's. */
export const pageValuesOf = (elements: ElementBox[]): Set<string> => {
  const roots = elements.filter(
    (element) =>
      BREADCRUMB_LABEL.test(element.label) ||
      (element.role === 'combobox' && !isInTableRow(element, elements)),
  )
  return new Set(
    roots
      .flatMap((root) => [root, ...descendantsOf(root, elements)])
      .map((element) => element.text)
      .filter((text) => text !== ''),
  )
}
