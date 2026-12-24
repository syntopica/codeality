import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { prismaBlocks } from '@/adapters/prisma/prismaBlocks.js'

/** The name of the model, type or view around a line of a schema file; undefined when the file or the block is not there. */
export const modelNameAt = (
  root: string,
  path: string,
  line: number,
): string | undefined => {
  const file = resolve(root, path)
  if (!existsSync(file)) return undefined
  const block = prismaBlocks(readFileSync(file, 'utf8')).find(
    ({ startLine, endLine }) => startLine <= line && line <= endLine,
  )
  return block && /(?:model|type|view)\s+(\w+)/.exec(block.text)?.[1]
}
