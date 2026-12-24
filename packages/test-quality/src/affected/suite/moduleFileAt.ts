import { join } from 'node:path'

import { textOf } from '@/affected/suite/textOf.js'
import type { FileReader } from '@/model/FileReader.js'
import { SOURCE_EXTENSIONS } from '@/model/SOURCE_EXTENSIONS.js'

/** The file an import of `path` loads: as written, a TypeScript source behind a `.js` name, with an extension, or an index. */
export const moduleFileAt = (
  io: FileReader,
  path: string,
): string | undefined => {
  const file = [
    path,
    path.replace(/\.([cm]?)js(x?)$/u, '.$1ts$2'),
    path.replace(/\.js$/u, '.tsx'),
    ...SOURCE_EXTENSIONS.map((extension) => path + extension),
    ...SOURCE_EXTENSIONS.map((extension) => join(path, `index${extension}`)),
  ].find((candidate) => textOf(io, candidate) !== undefined)
  return file === undefined ? undefined : io.realPath(file)
}
