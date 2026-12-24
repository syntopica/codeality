import { ALIAS_KEYWORDS } from '@/adapters/sqlite/ALIAS_KEYWORDS.js'
import { enclosingGroup } from '@/adapters/sqlite/enclosingGroup.js'
import { plainName } from '@/adapters/sqlite/plainName.js'
import { SOURCE_NAME } from '@/adapters/sqlite/SOURCE_NAME.js'
import type { SqlSource } from '@/adapters/sqlite/SqlSource.js'

/** Every name a statement may read or write, in the order it is written. */
export const sqlSources = (text: string): SqlSource[] =>
  [...text.matchAll(SOURCE_NAME)].flatMap((match) => {
    const { lead = '', schema, target = '', alias = '' } = match.groups ?? {}
    if (ALIAS_KEYWORDS.has(target.toLowerCase())) return []
    const named = alias !== '' && !ALIAS_KEYWORDS.has(alias.toLowerCase())
    return [
      {
        target: plainName(target),
        shown: plainName(named ? alias : target),
        qualified: schema !== undefined,
        listed: lead.startsWith(','),
        group: enclosingGroup(text, match.index),
      },
    ]
  })
