import { relative } from 'node:path'

import { collectDeps } from '../scaffold/collectDeps.mjs'
import { readManifest } from '../scaffold/readManifest.mjs'
import { workspaceRoots } from '../scaffold/workspaceRoots.mjs'

/**
 * The project's root manifest and each workspace member's, with their
 * dependencies, keyed by the path the lockfile uses (`.`, `apps/web`). A
 * member directory without a readable package.json is not an importer.
 */
export async function readImporters(root) {
  const importers = []
  for (const dir of [root, ...(await workspaceRoots(root))]) {
    let manifest
    try {
      manifest = await readManifest(dir)
    } catch {
      continue
    }
    importers.push({
      path: relative(root, dir) || '.',
      manifest,
      deps: collectDeps(manifest),
    })
  }
  return importers
}
