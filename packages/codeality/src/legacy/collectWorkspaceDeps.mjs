import { collectDeps } from '../scaffold/collectDeps.mjs'
import { readManifest } from '../scaffold/readManifest.mjs'
import { workspaceRoots } from '../scaffold/workspaceRoots.mjs'

// In a monorepo the per-workspace packages - eslint-config, tsconfig,
// code-policy - are declared by each workspace, not by the root. Reading the
// root manifest alone reports every one of them missing and tells the adopter
// to install packages it already has, which is how consumer-y, a repo running
// the whole toolchain, was told it had none of it.
export async function collectWorkspaceDeps(root) {
  const deps = {}
  for (const workspace of await workspaceRoots(root)) {
    try {
      Object.assign(deps, collectDeps(await readManifest(workspace)))
    } catch {
      /* a directory without a manifest is not a workspace */
    }
  }
  return deps
}
