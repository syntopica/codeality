import { canonicalType } from '@/rules/canonicalType.js'
import { SQL_TYPE_ALIASES } from '@/rules/SQL_TYPE_ALIASES.js'
import { topLevelText } from '@/sql/topLevelText.js'

/** The type of one function argument, in one spelling. PostgreSQL ignores the argument name, so a leading word that is not part of the type goes. */
export const argumentType = (argument: string): string => {
  const plain = topLevelText(
    // The one modifier that picks the type: up to 24 bits is `real`.
    argument.replace(/\bfloat ?\( ?(\d+) ?\)/, (_, bits: string) =>
      Number(bits) < 25 ? 'float4' : 'float8',
    ),
  )
    .replace(/ default\b.*$|:?=.*$/, '')
    .replace(
      /^(?:(?:(?:"[^"]*")+|[^\s"(),.;]+) )?(?:in out|inout|in|variadic) /,
      '',
    )
    .replace(/(?: ?\[[^\]]*\]| array\b)+/, '[]')
    .replaceAll(/\s+/g, ' ')
    .trim()
  const element = plain.replace(/ ?\[\]$/, '')
  const isWholeType =
    SQL_TYPE_ALIASES.has(element) ||
    /^interval (?:year|month|day|hour|minute|second)\b/.test(element)
  const type = isWholeType
    ? element
    : element.replace(/^(?:(?:"[^"]*")+|[^\s"(),.;]+) /, '')
  return canonicalType(type) + (plain.endsWith('[]') ? '[]' : '')
}
