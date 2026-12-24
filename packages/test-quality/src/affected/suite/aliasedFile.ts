import { dirname, join } from 'node:path'

import { ancestorDirectories } from '@/affected/suite/ancestorDirectories.js'
import { manifestAt } from '@/affected/suite/manifestAt.js'
import { moduleFileAt } from '@/affected/suite/moduleFileAt.js'
import type { FileReader } from '@/model/FileReader.js'

/**
 * The file an alias such as `@/x`, `~/x` or `@tests/x` most likely names. The
 * alias itself is set by code or by a tsconfig, so this looks for the path in
 * the importer's package and in its `src`, with and without the first segment.
 */
export const aliasedFile = (
  io: FileReader,
  importer: string,
  specifier: string,
): string | undefined => {
  const plain = specifier.replace(/^[@~#$]\/?/u, '')
  const names =
    plain === specifier ? [plain] : [plain, plain.replace(/^[^/]*\//u, '')]
  const above = ancestorDirectories(dirname(importer))
  const owner = above.findIndex((path) => manifestAt(io, path) !== undefined)
  for (const name of names) {
    for (const directory of above.slice(0, owner + 1)) {
      const file =
        moduleFileAt(io, join(directory, name)) ??
        moduleFileAt(io, join(directory, 'src', name))
      if (file !== undefined) return file
    }
  }
  return undefined
}
