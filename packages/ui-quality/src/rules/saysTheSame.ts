import type { ElementBox } from '@/model/ElementBox.js'
import { WORD } from '@/rules/WORD.js'

/** The same two words or more, over the whole text and not only what was kept. */
export const saysTheSame = (one: ElementBox, other: ElementBox): boolean =>
  one.text === other.text &&
  one.textTail === other.textTail &&
  one.textLength === other.textLength &&
  (one.text.match(WORD)?.length ?? 0) > 1
