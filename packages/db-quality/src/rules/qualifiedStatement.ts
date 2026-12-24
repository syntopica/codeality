import type { NameUse } from '@/rules/NameUse.js'
import { splitTopLevel } from '@/sql/splitTopLevel.js'

/** `text` with the schema `schemaOf` picks written before each unqualified table or function it creates, alters or drops. */
export const qualifiedStatement = (
  text: string,
  schemaOf: (use: NameUse) => string,
): string => {
  const [head, create, made, changed] =
    /^(?:(create) (?:or replace |unlogged )?(table|function|procedure) (?:if not exists )?|(?:alter|drop) (table|function|procedure|routine) (?:if exists )?(?:only )?|(?:create|alter|drop) policy (?:if exists )?(?:(?:"[^"]*")+|[^\s"(),.;]+) on )/.exec(
      text,
    ) ?? []
  if (head === undefined) return text
  const kind = (made ?? changed ?? 'table') === 'table' ? 'table' : 'function'
  const rest = text.slice(head.length)
  const names = /^drop (?!policy )/.test(head) ? splitTopLevel(rest) : [rest]
  const qualified = names.map((item) => {
    const name = /^(?:(?:"[^"]*")+|[^\s"(),.;]+)(?=[\s(]|$)/.exec(item)?.[0]
    if (name === undefined) return item
    const schema = schemaOf({ kind, name, creates: create !== undefined })
    return `"${schema}".${item}`
  })
  return head + qualified.join(', ')
}
