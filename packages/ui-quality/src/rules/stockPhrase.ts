import { isInCode } from '@/rules/isInCode.js'
import { isUserContent } from '@/rules/isUserContent.js'
import type { Rule } from '@/rules/Rule.js'
import { STOCK_PHRASE } from '@/rules/STOCK_PHRASE.js'

// Opt-in, through `enable: ["stock-phrase"]`: "seamless" and "supercharge" fit
// any product and say nothing about this one, but the words a brand sells
// itself with are its own choice. One finding for each phrase. The probe keeps
// the first 80 characters of a text, so one further in is not seen.
export const stockPhrase: Rule = ({ elements }, context) => {
  if (!context.enabled.includes('stock-phrase')) return []
  return elements.flatMap((element) => {
    const phrase = STOCK_PHRASE.exec(element.text)?.[0]
    if (
      !phrase ||
      isUserContent(element, elements) ||
      isInCode(element, elements)
    )
      return []
    return [
      {
        rule: 'stock-phrase',
        severity: 'error',
        message: `"${element.text}" leans on "${phrase}", which fits any product; say what this one does`,
        subject: element.selector,
        identity: phrase.toLowerCase(),
      },
    ]
  })
}
