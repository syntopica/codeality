import type { ElementBox } from '@/model/ElementBox.js'
import { ancestorsOf } from '@/rules/ancestorsOf.js'
import { CODE_TAGS } from '@/rules/CODE_TAGS.js'

/** Inside literal text such as `code` or `kbd`. */
export const isInCode = (
  element: ElementBox,
  elements: ElementBox[],
): boolean =>
  [element, ...ancestorsOf(element, elements)].some((box) =>
    CODE_TAGS.has(box.tag),
  )
