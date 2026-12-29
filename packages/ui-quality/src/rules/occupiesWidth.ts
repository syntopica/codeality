import type { ElementBox } from '@/model/ElementBox.js'
import { FIELD_TAGS } from '@/rules/FIELD_TAGS.js'
import { MEDIA_TAGS } from '@/rules/MEDIA_TAGS.js'

/** Whether a box takes its whole width by itself, text or not: a control or a piece of media. */
export const occupiesWidth = (box: ElementBox): boolean =>
  box.isControl || FIELD_TAGS.has(box.tag) || MEDIA_TAGS.has(box.tag)
