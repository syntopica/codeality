import type { ElementBox } from '@/model/ElementBox.js'
import { ancestorsOf } from '@/rules/ancestorsOf.js'
import { FILTER_NAME } from '@/rules/FILTER_NAME.js'
import { itemNameOf } from '@/rules/itemNameOf.js'

/**
 * Whether the main region offers, outside the rows of its tables, a field, a
 * picker or a button that searches or filters.
 */
export const hasFilterControl = (elements: ElementBox[]): boolean =>
  elements.some((element) => {
    const above = ancestorsOf(element, elements)
    if (!above.some(({ isMain }) => isMain)) return false
    if (above.some(({ tag }) => tag === 'tbody')) return false
    return (
      element.isTextEntry ||
      element.role === 'combobox' ||
      element.role === 'searchbox' ||
      (element.tappable && FILTER_NAME.test(itemNameOf(element, elements)))
    )
  })
