import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { prismaBlocks } from '@/adapters/prisma/prismaBlocks.js'
import { relationIsIndexed } from '@/adapters/prisma/relationIsIndexed.js'
import type { Finding } from '@/model/Finding.js'

// prisma-lint's require-field-index never reads `@@id` and keeps only the first
// field of an index, so it reports the leading column of a composite primary
// key and the second field of a composite relation that has its exact index.
/** True for a require-field-index finding on a relation that an index, `@@id` or `@@unique` of the model already serves. */
export const isServedRelationField = (
  root: string,
  finding: Finding,
): boolean => {
  const path = resolve(root, finding.path)
  if (finding.code !== 'BDB200/require-field-index' || !existsSync(path))
    return false
  const block = prismaBlocks(readFileSync(path, 'utf8')).find(
    ({ startLine, endLine }) =>
      startLine <= finding.line && finding.line <= endLine,
  )
  return block !== undefined && relationIsIndexed(block.text, finding.subject)
}
