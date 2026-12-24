import { unquotedIdentifier } from '@/sql/unquotedIdentifier.js'

/** The column an index element names, undefined when it is an expression. */
export const indexedColumnName = (element: string): string | undefined => {
  const name = /^("[^"]+"|[a-z_][\w$]*)(?: .*)?$/.exec(element)?.[1]
  return name === undefined ? undefined : unquotedIdentifier(name)
}
