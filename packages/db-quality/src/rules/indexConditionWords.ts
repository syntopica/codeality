import { unquotedIdentifier } from '@/sql/unquotedIdentifier.js'

/** The words of the WHERE clause in what follows the column list of a `create index`; undefined when it indexes every row. */
export const indexConditionWords = (tail: string): string[] | undefined =>
  /(?:^|[ )])where\b(.+)$/
    .exec(tail)?.[1]
    ?.replaceAll(/'(?:[^']|'')*'/g, '')
    .match(/"[^"]+"|[a-z_][\w$]*/g)
    ?.map(unquotedIdentifier)
