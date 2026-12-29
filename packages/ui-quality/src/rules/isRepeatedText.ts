import type { ElementBox } from '@/model/ElementBox.js'
import { isRecordText } from '@/rules/isRecordText.js'
import { looksDifferent } from '@/rules/looksDifferent.js'
import { saysTheSame } from '@/rules/saysTheSame.js'

/**
 * Two neighbours of one record saying the same two words or more. Outside a
 * table row they must also look different: two log lines that happen to agree
 * look alike.
 */
export const isRepeatedText = (
  one: ElementBox,
  other: ElementBox,
  inRow: boolean,
): boolean =>
  saysTheSame(one, other) &&
  !(one.tappable && other.tappable) &&
  isRecordText(one) &&
  isRecordText(other) &&
  (inRow || looksDifferent(one, other))
