import type { ElementBox } from '@/model/ElementBox.js'
import { ancestorsOf } from '@/rules/ancestorsOf.js'

/**
 * The tables of the main region that are the screen's lists: one inside a form
 * or a dialog is a picker or a summary of what is being edited.
 */
export const listTablesOf = (elements: ElementBox[]): ElementBox[] =>
  elements.filter((element) => {
    if (element.tag !== 'table') return false
    const above = ancestorsOf(element, elements)
    return (
      above.some(({ isMain }) => isMain) &&
      !above.some(({ tag, isDialog }) => tag === 'form' || isDialog)
    )
  })
