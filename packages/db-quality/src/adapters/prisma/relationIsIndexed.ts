import { attributeArguments } from '@/adapters/prisma/attributeArguments.js'
import { fieldList } from '@/adapters/prisma/fieldList.js'
import { leadsWith } from '@/adapters/prisma/leadsWith.js'
import { servingIndexes } from '@/adapters/prisma/servingIndexes.js'

/** True when every relation of the block that uses the field has an index whose first columns are the relation's fields. */
export const relationIsIndexed = (block: string, field: string): boolean => {
  const indexes = servingIndexes(block)
  const relations = attributeArguments(block, /(?<!@)@relation\s*\(/g)
    .map((args) => fieldList(/\bfields\s*:[\s\S]*/.exec(args)?.[0] ?? ''))
    .filter((fields) => fields.includes(field))
  return (
    relations.length > 0 &&
    relations.every((fields) =>
      indexes.some((index) => leadsWith(index, fields)),
    )
  )
}
