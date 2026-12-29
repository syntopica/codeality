import type { Rule } from '@/rules/Rule.js'
import { truncatedValueOf } from '@/rules/truncatedValueOf.js'

// An ellipsis says something is hidden, and a reader can guess the rest of a
// name. Nobody can guess the rest of a date, an amount or a document number,
// and what is left reads as another one. A title attribute does not help: it
// needs a pointer. The value may sit in a child of the box that cuts it.
export const valueTruncated: Rule = (snapshot) =>
  snapshot.elements.flatMap((element) => {
    const value = truncatedValueOf(element, snapshot.elements)
    if (value === null) return []
    return [
      {
        rule: 'value-truncated',
        severity: 'error',
        message: `"${value}" is cut with an ellipsis; a date, an amount or a document number has to show whole`,
        subject: element.selector,
        identity: element.signature,
      },
    ]
  })
