import { isBuiltin } from 'node:module'
import { dirname, isAbsolute, join, resolve } from 'node:path'

import { aliasedFile } from '@/affected/suite/aliasedFile.js'
import { installedPackage } from '@/affected/suite/installedPackage.js'
import { moduleFileAt } from '@/affected/suite/moduleFileAt.js'
import { packageEntry } from '@/affected/suite/packageEntry.js'
import type { FileReader } from '@/model/FileReader.js'
import { PACKAGE_NAME } from '@/model/PACKAGE_NAME.js'

/**
 * The project or workspace file an import loads; undefined for a published
 * package, a builtin, or an import that cannot be followed by reading alone.
 */
export const importedFile = (
  io: FileReader,
  importer: string,
  specifier: string,
): string | undefined => {
  const path = specifier.replace(/\?.*$/u, '')
  if (/^\.{1,2}(?:\/|$)/u.test(path) || isAbsolute(path))
    return moduleFileAt(io, resolve(dirname(importer), path))
  if (isBuiltin(path)) return undefined
  const [name = path] = PACKAGE_NAME.exec(path) ?? []
  const installed = installedPackage(io, dirname(importer), name)
  if (installed === undefined) return aliasedFile(io, importer, path)
  const { directory, manifest } = installed
  if (/[\\/]node_modules[\\/]/u.test(directory)) return undefined
  const entry = packageEntry(manifest, `.${path.slice(name.length)}`)
  return entry === undefined
    ? undefined
    : moduleFileAt(io, join(directory, entry))
}
