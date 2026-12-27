import type { ElementBox } from '@/model/ElementBox.js'
import { rowTexts } from '@/rules/rowTexts.js'

/** What a box says, its own text and that of everything in it. */
export const shownTextOf = (box: ElementBox, elements: ElementBox[]): string =>
  rowTexts(box, elements)
    .map((part) => part.text)
    .join(' ')
