import { importedFile } from '@/affected/suite/importedFile.js'
import { importSpecifiers } from '@/affected/suite/importSpecifiers.js'
import { textOf } from '@/affected/suite/textOf.js'
import { parseSource } from '@/inventory/parseSource.js'
import type { FileReader } from '@/model/FileReader.js'

/** `starts` and every project or workspace file they import, directly or not. */
export const reachedFiles = (io: FileReader, starts: string[]): Set<string> => {
  const reached = new Set(starts)
  // A Set visits what is added during the loop.
  for (const file of reached) {
    const tree = parseSource(file, textOf(io, file) ?? '')
    if (tree === undefined) continue
    for (const specifier of importSpecifiers(tree)) {
      const target = importedFile(io, file, specifier)
      if (target !== undefined) reached.add(target)
    }
  }
  return reached
}
