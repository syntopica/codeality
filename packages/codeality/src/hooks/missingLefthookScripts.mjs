import { access } from 'node:fs/promises'
import { resolve } from 'node:path'

import { lefthookScriptNames } from './lefthookScriptNames.mjs'
import { lefthookScriptPaths } from './lefthookScriptPaths.mjs'

/**
 * The path of each script a lefthook hook declares and the repository does not
 * have: lefthook fails the hook on it. Empty while part of the config is not
 * read, because a remote brings scripts of its own.
 */
export async function missingLefthookScripts(
  repoRoot,
  hook,
  { config, unread },
) {
  if (unread.length) return []
  const missing = []
  for (const name of lefthookScriptNames(config[hook])) {
    const paths = lefthookScriptPaths(config, hook, name)
    const found = await Promise.any(
      paths.map((path) => access(resolve(repoRoot, path)).then(() => true)),
    ).catch(() => false)
    if (!found) missing.push(paths[0])
  }
  return missing
}
