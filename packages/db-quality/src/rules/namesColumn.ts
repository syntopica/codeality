import { BEFORE_OPERAND } from '@/rules/BEFORE_OPERAND.js'
import { VALUE_KEYWORDS } from '@/rules/VALUE_KEYWORDS.js'
import { withoutLiterals } from '@/rules/withoutLiterals.js'

/**
 * True when a `select` without FROM names a column, which can only be one of
 * the row outside it. Casts, aliases, functions and named arguments are not
 * columns; a word whose role is unclear is not taken for one.
 */
export const namesColumn = (select: string): boolean => {
  const text = withoutLiterals(select)
    .replaceAll(/(?:::|\bas) ?(?:"[^"]*"|[\w$]+)(?:\.(?:"[^"]*"|[\w$]+))?/g, '')
    .replaceAll(/\bextract ?\( ?\w+ from\b/g, 'extract(')
  const names = text.matchAll(
    /(?:"[^"]*"|[\p{L}_][\p{L}\w$]*)(?:\.(?:"[^"]*"|[\p{L}_][\p{L}\w$]*))*/gu,
  )
  return [...names].some(
    ({ 0: name, index }) =>
      !VALUE_KEYWORDS.has(name) &&
      BEFORE_OPERAND.test(text.slice(0, index)) &&
      !/^ ?(?:\(|''|\.|=>|:=)/.test(text.slice(index + name.length)),
  )
}
