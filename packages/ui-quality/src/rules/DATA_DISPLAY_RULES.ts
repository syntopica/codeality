import { crowdedMetaLine } from '@/rules/crowdedMetaLine.js'
import { dateLocale } from '@/rules/dateLocale.js'
import { labelWrap } from '@/rules/labelWrap.js'
import { listDanglingRule } from '@/rules/listDanglingRule.js'
import { mixedColumnFormat } from '@/rules/mixedColumnFormat.js'
import { moneyWithoutUnit } from '@/rules/moneyWithoutUnit.js'
import { monospaceProse } from '@/rules/monospaceProse.js'
import { redundantTotal } from '@/rules/redundantTotal.js'
import { repeatedText } from '@/rules/repeatedText.js'
import type { Rule } from '@/rules/Rule.js'
import { unbreakableOverflow } from '@/rules/unbreakableOverflow.js'
import { untranslatedText } from '@/rules/untranslatedText.js'
import { valueTruncated } from '@/rules/valueTruncated.js'

/** The rules about how data reads in lists and panels: dates, amounts, totals, labels, dividers and type. */
export const DATA_DISPLAY_RULES: Rule[] = [
  mixedColumnFormat,
  crowdedMetaLine,
  dateLocale,
  labelWrap,
  listDanglingRule,
  moneyWithoutUnit,
  monospaceProse,
  redundantTotal,
  repeatedText,
  unbreakableOverflow,
  untranslatedText,
  valueTruncated,
]
