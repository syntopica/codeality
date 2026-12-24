import type { ElementBox } from '@/model/ElementBox.js'
import { ACTION_TAGS } from '@/rules/ACTION_TAGS.js'
import { OPERABLE_ROLES } from '@/rules/OPERABLE_ROLES.js'

/** A link, a button or a field of any type, by its tag or by its role. */
export const isOperable = (element: ElementBox): boolean =>
  ACTION_TAGS.has(element.tag) ||
  element.tag === 'input' ||
  element.isControl ||
  element.isTextEntry ||
  element.tappable ||
  OPERABLE_ROLES.has(element.role)
