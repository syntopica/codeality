import { existsSync } from 'node:fs'
import { realpath } from 'node:fs/promises'
import { basename, resolve } from 'node:path'

import { discoverRepositories } from '../discovery/discoverRepositories.mjs'
import { findGitRoot } from '../discovery/findGitRoot.mjs'
import { readWorkspaceConfig } from '../discovery/readWorkspaceConfig.mjs'
import { folderOf } from './folderOf.mjs'

/**
 * The repositories a command runs over: every one under the workspace root,
 * or the git root enclosing each path. Each repository appears once and carries
 * the paths given inside it as its `focus`. Returns `{ repos, ignored }`, or `{ error }` for an invocation
 * that names nothing usable (exit 2).
 */
export async function resolveRepositories({
  cwd,
  home,
  workspace,
  root,
  paths,
}) {
  // git reports real paths; a root or target reached through a symlink
  // (macOS /var, a linked ~/p) has to be compared in the same form.
  const real = async (path) => {
    try {
      // eslint-disable-next-line security/detect-non-literal-fs-filename -- the path the person passed
      return await realpath(path)
    } catch {
      return path
    }
  }
  if (workspace) {
    const base = await real(resolve(cwd, root ?? resolve(home, 'p')))
    let config
    try {
      config = await readWorkspaceConfig(base)
    } catch (error) {
      return { error: error.message }
    }
    const { repos, ignored } = await discoverRepositories(base, config)
    if (!repos.length && !ignored.length) {
      return { error: `no git repository under ${base}` }
    }
    return { repos: repos.map((repo) => ({ ...repo, focus: null })), ignored }
  }
  const repos = []
  for (const path of paths) {
    // A file stands for the folder that holds it.
    const given = resolve(cwd, path)
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- the path the person passed
    if (!existsSync(given)) return { error: `${given} does not exist` }
    const target = await folderOf(await real(given))
    const found = await findGitRoot(target)
    if (!found) return { error: `${target} is not inside a git repository` }
    const same = repos.find((repo) => repo.root === found.root)
    if (same) same.focus.push(target)
    else repos.push({ name: basename(found.root), ...found, focus: [target] })
  }
  return { repos, ignored: [] }
}
