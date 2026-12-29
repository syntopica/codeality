import type { ElementBox } from '@/model/ElementBox.js'
import { ancestorsOf } from '@/rules/ancestorsOf.js'
import { descendantsOf } from '@/rules/descendantsOf.js'

/** Every `tr` of this table itself outside its `thead`. */
export const bodyAndFootRowsOf = (
  table: ElementBox,
  elements: ElementBox[],
): ElementBox[] =>
  descendantsOf(table, elements).filter((row) => {
    if (row.tag !== 'tr') return false
    const above = ancestorsOf(row, elements)
    return (
      above.find(({ tag }) => tag === 'table') === table &&
      !above.some(({ tag }) => tag === 'thead')
    )
  })
