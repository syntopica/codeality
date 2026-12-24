import { join } from 'node:path'

import { readInstalledVersion } from './readInstalledVersion.mjs'

/**
 * The version of `name` that `importer` (`.` or a workspace member's path) of
 * the project at `root` resolves: its installed copy, or on a fresh clone with
 * no node_modules the version it locks in `lock` (from `readPnpmLock`), or the
 * copy npm and yarn hoist to the root. Null when none says.
 */
export async function readResolvedVersion(root, name, lock, importer = '.') {
  const installed = await readInstalledVersion(join(root, importer), name)
  if (installed) return installed
  const locked = lock?.importers[importer]?.[name]?.version
  if (/^\d+\.\d+\.\d+/.test(locked ?? '')) return locked
  return importer === '.' ? null : readInstalledVersion(root, name)
}
