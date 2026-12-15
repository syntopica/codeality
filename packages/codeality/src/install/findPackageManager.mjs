import { dirname, resolve } from 'node:path'

import { detectPackageManager } from '../npm/detectPackageManager.mjs'

/**
 * The package manager of a project: its own, or the one of the nearest
 * directory above it inside the repository, since a workspace member has no
 * lockfile and no `packageManager` field. Returns detectPackageManager's
 * shape; `name` is null when nothing up to the root declares one.
 */
export async function findPackageManager(root, project) {
  let directory = project
  for (;;) {
    const manager = await detectPackageManager(resolve(root, directory))
    if (manager.name || directory === '.') return manager
    directory = dirname(directory)
  }
}
