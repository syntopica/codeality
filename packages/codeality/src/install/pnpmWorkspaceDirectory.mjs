import { access } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'

/**
 * Where pnpm reads the workspace settings of a project: the nearest directory,
 * from the project up to the repository root, with a pnpm-workspace.yaml. A
 * project under none of them is its own root.
 */
export async function pnpmWorkspaceDirectory(root, project) {
  let directory = project
  for (;;) {
    const found = await access(
      resolve(root, directory, 'pnpm-workspace.yaml'),
    ).then(
      () => true,
      () => false,
    )
    if (found) return directory
    if (directory === '.') return project
    directory = dirname(directory)
  }
}
