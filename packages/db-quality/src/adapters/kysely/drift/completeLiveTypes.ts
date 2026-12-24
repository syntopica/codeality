import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

import { BUFFER_TYPES } from '@/adapters/kysely/drift/BUFFER_TYPES.js'
import { bufferIsUnresolved } from '@/adapters/kysely/drift/bufferIsUnresolved.js'
import type { DriftProgram } from '@/adapters/kysely/drift/DriftProgram.js'
import type { DriftTypeScript } from '@/adapters/kysely/drift/DriftTypeScript.js'
import { INTERVAL_TYPES } from '@/adapters/kysely/drift/INTERVAL_TYPES.js'
import { intervalIsUnresolved } from '@/adapters/kysely/drift/intervalIsUnresolved.js'

// kysely-codegen types an interval column with `postgres-interval`, which pnpm
// does not expose to the project, and a bytea one with the global `Buffer`,
// which needs @types/node loaded. A name that does not resolve is `any` to the
// compiler, and `any` satisfies every declared type, so a drifted column would
// pass. The missing definitions are written next to the generated file, in the
// scratch directory; what the project itself resolves is left alone.
/** Rewrites the generated types so both names resolve; true when the file changed and must be compiled again. */
export const completeLiveTypes = (
  ts: DriftTypeScript,
  program: DriftProgram,
  livePath: string,
): boolean => {
  const liveFile = program.getSourceFile(livePath)
  if (liveFile === undefined) return false
  const checker = program.getTypeChecker()
  const scratch = dirname(livePath)
  let text = liveFile.text

  if (intervalIsUnresolved(ts, checker, liveFile)) {
    writeFileSync(join(scratch, 'interval.d.ts'), INTERVAL_TYPES)
    text = text.replace(
      /from\s*(['"])postgres-interval\1/,
      "from './interval.js'",
    )
  }
  if (bufferIsUnresolved(ts, checker, liveFile)) {
    const { resolvedTypeReferenceDirective: node } =
      ts.resolveTypeReferenceDirective(
        'node',
        livePath,
        program.getCompilerOptions(),
        ts.sys,
      )
    if (node === undefined)
      writeFileSync(join(scratch, 'buffer.d.ts'), BUFFER_TYPES)
    const reference = node ? 'types="node"' : 'path="./buffer.d.ts"'
    text = `/// <reference ${reference} />\n${text}`
  }

  if (text === liveFile.text) return false
  writeFileSync(livePath, text)
  return true
}
