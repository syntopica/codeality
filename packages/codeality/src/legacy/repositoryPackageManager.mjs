import { realpath } from 'node:fs/promises'
import { relative } from 'node:path'

import { findGitRoot } from '../discovery/findGitRoot.mjs'
import { findPackageManager } from '../install/findPackageManager.mjs'

/**
 * The package manager of a directory or of the nearest one above it in its
 * repository, or null when none of them declares one.
 */
export async function repositoryPackageManager(directory) {
  const root = (await findGitRoot(directory))?.root
  if (!root) return (await findPackageManager(directory, '.')).name
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- the directory the CLI runs in
  const project = relative(root, await realpath(directory)) || '.'
  return (await findPackageManager(root, project)).name
}
