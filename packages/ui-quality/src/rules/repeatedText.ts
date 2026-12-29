import type { RawFinding } from '@/model/RawFinding.js'
import { childrenIndexOf } from '@/rules/childrenIndexOf.js'
import { isRepeatedText } from '@/rules/isRepeatedText.js'
import { isTwinColumn } from '@/rules/isTwinColumn.js'
import type { Rule } from '@/rules/Rule.js'
import { soleTextOf } from '@/rules/soleTextOf.js'

// A record with no description of its own printing its name twice reads as a
// mistake, and on an issued document it is one.
export const repeatedText: Rule = ({ elements }) => {
  const findings: RawFinding[] = []
  for (const [parentId, siblings] of childrenIndexOf(elements)) {
    const parent = elements[parentId]
    if (!parent) continue
    for (const [index, sibling] of siblings.slice(1).entries()) {
      const previous = siblings[index]
      // Two list items or rows are two records, not one saying a thing twice.
      if (!previous || ['li', 'tr', 'article'].includes(sibling.tag)) continue
      const one = soleTextOf(previous, elements)
      const other = soleTextOf(sibling, elements)
      const twins = isTwinColumn(parent, index, elements)
      if (!one || !other || !isRepeatedText(one, other, twins)) continue
      findings.push({
        rule: 'repeated-text',
        severity: 'error',
        message: `"${one.text}" is shown twice side by side in one record; leave the second place empty, or show what it is for`,
        subject: other.selector,
        identity: `${parent.selector}:${one.text}`,
      })
    }
  }
  return findings
}
