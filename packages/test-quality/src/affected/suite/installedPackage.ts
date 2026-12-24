import { join } from 'node:path'

import { ancestorDirectories } from '@/affected/suite/ancestorDirectories.js'
import { manifestAt } from '@/affected/suite/manifestAt.js'
import type { FileReader } from '@/model/FileReader.js'
import type { InstalledPackage } from '@/model/InstalledPackage.js'

/** The nearest `node_modules/<name>` above a directory: its real path and its manifest. */
export const installedPackage = (
  io: FileReader,
  from: string,
  name: string,
): InstalledPackage | undefined => {
  for (const parent of ancestorDirectories(from)) {
    const directory = join(parent, 'node_modules', name)
    const manifest = manifestAt(io, directory)
    if (manifest !== undefined)
      return { directory: io.realPath(directory), manifest }
  }
  return undefined
}
