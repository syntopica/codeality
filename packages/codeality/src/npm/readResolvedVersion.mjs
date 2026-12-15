import { readInstalledVersion } from './readInstalledVersion.mjs'

/**
 * The version of `name` the project at `root` resolves: the installed copy,
 * or on a fresh clone with no node_modules the version its root importer
 * locks in `lock` (from `readPnpmLock`). Null when neither says.
 */
export async function readResolvedVersion(root, name, lock) {
  const installed = await readInstalledVersion(root, name)
  if (installed) return installed
  const locked = lock?.importers['.']?.[name]?.version
  return /^\d+\.\d+\.\d+/.test(locked ?? '') ? locked : null
}
