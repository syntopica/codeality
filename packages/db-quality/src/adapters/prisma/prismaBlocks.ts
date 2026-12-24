import { linesIn } from '@/adapters/prisma/linesIn.js'
import type { PrismaBlock } from '@/adapters/prisma/PrismaBlock.js'
import { withoutCommentsAndStrings } from '@/adapters/prisma/withoutCommentsAndStrings.js'

/** Every block of a Prisma schema that can hold fields and indexes. */
export const prismaBlocks = (schema: string): PrismaBlock[] => {
  const text = withoutCommentsAndStrings(schema)
  return [
    ...text.matchAll(/^[ \t]*(?:model|type|view)\s+\w+\s*\{[^}]*\}/gm),
  ].map((match) => {
    const startLine = linesIn(text.slice(0, match.index))
    return {
      text: match[0],
      startLine,
      endLine: startLine + linesIn(match[0]) - 1,
    }
  })
}
