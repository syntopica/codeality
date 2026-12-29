import type { ElementBox } from '@/model/ElementBox.js'
import { isRecordText } from '@/rules/isRecordText.js'
import { looksDifferent } from '@/rules/looksDifferent.js'
import { saysTheSame } from '@/rules/saysTheSame.js'

/**
 * Two neighbours of one record saying the same two words or more. They must
 * also look different, as two log lines or two columns that happen to agree do
 * not, unless they are one table column rendered twice.
 */
export const isRepeatedText = (
  one: ElementBox,
  other: ElementBox,
  twinColumns: boolean,
): boolean =>
  saysTheSame(one, other) &&
  !(one.tappable && other.tappable) &&
  isRecordText(one) &&
  isRecordText(other) &&
  (twinColumns || looksDifferent(one, other))
