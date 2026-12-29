import { access } from 'node:fs/promises'
import { resolve } from 'node:path'

import { readManifest } from '../scaffold/readManifest.mjs'

/**
 * Whether a project directory is the root of a workspace: Yarn reads
 * `workspaces` of its package.json, pnpm its pnpm-workspace.yaml.
 */
export async function isWorkspaceRoot(root, project, manager) {
  const directory = resolve(root, project)
  try {
    if (manager === 'yarn-classic') {
      return (await readManifest(directory)).workspaces !== undefined
    }
    await access(resolve(directory, 'pnpm-workspace.yaml'))
    return true
  } catch {
    return false
  }
}
