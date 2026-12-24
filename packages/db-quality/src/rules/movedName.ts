import { unquotedIdentifier } from '@/sql/unquotedIdentifier.js'

/** The qualified name `rename to` or `set schema` gives an object, undefined when `action` is neither. */
export const movedName = (
  qualified: string,
  action: string,
): string | undefined => {
  const [schema = '', name = ''] = qualified.split('.')
  const [, verb, to] =
    /^(rename to|set schema) ((?:"[^"]*")+|[^\s"(),.;]+)$/.exec(action) ?? []
  if (to === undefined) return undefined
  return verb === 'rename to'
    ? `${schema}.${unquotedIdentifier(to)}`
    : `${unquotedIdentifier(to)}.${name}`
}
