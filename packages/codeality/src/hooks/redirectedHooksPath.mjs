import { join, relative } from 'node:path'

/**
 * Where `core.hooksPath` sends git's hooks, from the repository root, or null
 * when it is unset or names the default folder. lefthook refuses to install
 * while it is set, so nothing here can run `lefthook install`.
 */
export function redirectedHooksPath(root, { configured, hooksDir }) {
  if (!configured || hooksDir === join(root, '.git', 'hooks')) return null
  return relative(root, hooksDir)
}
