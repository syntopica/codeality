import { access } from 'node:fs/promises'
import { join } from 'node:path'

import { findLefthookConfig } from './findLefthookConfig.mjs'
import { readHookState } from './readHookState.mjs'
import { redirectedHooksPath } from './redirectedHooksPath.mjs'

/**
 * The git hooks a repository without lefthook already has, in words, or null.
 * `lefthook install` would rename a hook file it did not write to `<name>.old`,
 * and it fails where `core.hooksPath` is set, so a repository with any of them
 * keeps its own hooks.
 */
export async function findOtherHookManager(root, manifest) {
  if (await findLefthookConfig(root)) return null
  // A folder that is not a git repository yet has no hooks.
  const state = await readHookState(root).catch(() => null)
  const path = state && redirectedHooksPath(root, state)
  if (path !== null) return `core.hooksPath is ${path}`
  for (const [hook, { exists, manager }] of Object.entries(
    state?.hooks ?? {},
  )) {
    if (exists && manager !== 'lefthook') {
      return `the ${hook} hook of this clone was not written by lefthook`
    }
  }
  if (manifest['simple-git-hooks']) {
    return 'package.json configures simple-git-hooks'
  }
  for (const name of ['.pre-commit-config.yaml', '.husky']) {
    const found = await access(join(root, name)).then(
      () => true,
      () => false,
    )
    if (found) return `the repository has ${name}`
  }
  return null
}
