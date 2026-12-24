import { existsSync, readFileSync } from 'node:fs'
import { join, normalize } from 'node:path'

import { holdsPrismaFile } from '@/config/holdsPrismaFile.js'
import { isDirectory } from '@/config/isDirectory.js'
import type { PackageManifest } from '@/config/PackageManifest.js'

// The setting the Prisma CLI itself reads comes first: it can name the whole
// `prisma` folder, of which schema.prisma would be only one file. A
// prisma.config.ts is code, and init does not run the project's code.
/** The Prisma schema file, or the folder of a schema split over several files, relative to the project. */
export const detectPrismaSchema = (root: string): string | undefined => {
  const manifest = join(root, 'package.json')
  const declared = existsSync(manifest)
    ? (JSON.parse(readFileSync(manifest, 'utf8')) as PackageManifest).prisma
        ?.schema
    : undefined
  return [
    ...(typeof declared === 'string'
      ? [normalize(declared).replaceAll('\\', '/').replace(/\/$/, '')]
      : []),
    'prisma/schema.prisma',
    'prisma/schema',
  ].find((path) => {
    if (path.startsWith('..') || path.startsWith('/')) return false
    const full = join(root, path)
    return isDirectory(full)
      ? holdsPrismaFile(full)
      : path.endsWith('.prisma') && existsSync(full)
  })
}
