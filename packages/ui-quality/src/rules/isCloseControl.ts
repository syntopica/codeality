import type { ElementBox } from '@/model/ElementBox.js'
import { CLOSE_CONTROL_NAME } from '@/rules/CLOSE_CONTROL_NAME.js'
import { descendantsOf } from '@/rules/descendantsOf.js'

/** Whether an action only closes what holds it, by its `aria-label`, its own text (a shortcut hint may follow it) or all the text inside it. */
export const isCloseControl = (
  element: ElementBox,
  elements: ElementBox[],
): boolean => {
  if (
    [element.label, element.text].some((name) => CLOSE_CONTROL_NAME.test(name))
  )
    return true
  const texts = [element, ...descendantsOf(element, elements)]
    .map(({ text }) => text)
    .filter((text) => text !== '')
  return (
    texts.length > 0 && texts.every((text) => CLOSE_CONTROL_NAME.test(text))
  )
}
