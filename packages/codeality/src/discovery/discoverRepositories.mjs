import { lstat, readdir } from 'node:fs/promises'
import { relative, resolve } from 'node:path'

import { findGitRoot } from './findGitRoot.mjs'

/**
 * Every git repository under `root`, nested checkouts included, each counted
 * once: candidates are deduplicated by their common git dir, so a linked
 * worktree never repeats its main checkout. Ignored paths are neither entered
 * nor counted, and come back in `ignored`. The walk skips dependency, build
 * and dot directories and never follows symlinks.
 */
export async function discoverRepositories(root, { ignore, maxDepth = 4 }) {
  const skip = new Set(['node_modules', 'build', 'dist', 'target'])
  const ignoredPaths = new Map(ignore.map((entry) => [entry.path, entry]))
  const ignored = []
  const candidates = []
  const walk = async (dir, depth) => {
    const rel = relative(root, dir)
    if (ignoredPaths.has(rel)) {
      ignored.push(ignoredPaths.get(rel))
      return
    }
    let git = null
    try {
      // A path under the workspace root this command was pointed at.
      // eslint-disable-next-line security/detect-non-literal-fs-filename
      git = await lstat(resolve(dir, '.git'))
    } catch {
      /* not a repository root */
    }
    if (git) candidates.push({ dir, main: git.isDirectory() })
    if (depth >= maxDepth) return
    let entries
    try {
      // eslint-disable-next-line security/detect-non-literal-fs-filename
      entries = await readdir(dir, { withFileTypes: true })
    } catch {
      return
    }
    for (const entry of entries) {
      if (!entry.isDirectory() || entry.name.startsWith('.')) continue
      if (skip.has(entry.name)) continue
      await walk(resolve(dir, entry.name), depth + 1)
    }
  }
  await walk(root, 0)

  const byCommonDir = new Map()
  for (const candidate of candidates) {
    const found = await findGitRoot(candidate.dir)
    if (!found || found.root !== candidate.dir) continue
    const seen = byCommonDir.get(found.commonDir)
    if (seen && (seen.main || !candidate.main)) continue
    byCommonDir.set(found.commonDir, { ...found, main: candidate.main })
  }
  const repos = [...byCommonDir.values()]
    .map(({ root: repoRoot, commonDir }) => ({
      name: relative(root, repoRoot) || '.',
      root: repoRoot,
      commonDir,
    }))
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
  return { repos, ignored }
}
