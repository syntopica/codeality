import { asciiEllipsis } from '@/rules/asciiEllipsis.js'
import { helperTextEveryField } from '@/rules/helperTextEveryField.js'
import { labelPunctuation } from '@/rules/labelPunctuation.js'
import { placeholderAsLabel } from '@/rules/placeholderAsLabel.js'
import type { Rule } from '@/rules/Rule.js'
import { stockPhrase } from '@/rules/stockPhrase.js'
import { timeWithoutDatetime } from '@/rules/timeWithoutDatetime.js'
import { vagueButton } from '@/rules/vagueButton.js'

/** The rules about wording and labelling: ellipses, field labels and timestamps. */
export const COPY_RULES: Rule[] = [
  vagueButton,
  stockPhrase,
  asciiEllipsis,
  helperTextEveryField,
  labelPunctuation,
  placeholderAsLabel,
  timeWithoutDatetime,
]
