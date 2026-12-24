import { attributeArguments } from '@/adapters/prisma/attributeArguments.js'
import { fieldList } from '@/adapters/prisma/fieldList.js'
import { isWholeBtree } from '@/adapters/prisma/isWholeBtree.js'

/** The column lists, in order, of every `@@id`, `@@unique` and `@@index` that a search on their first columns can use. */
export const servingIndexes = (block: string): string[][] =>
  attributeArguments(block, /@@(?:id|unique|index)\s*\(/g)
    .filter(isWholeBtree)
    .map(fieldList)
