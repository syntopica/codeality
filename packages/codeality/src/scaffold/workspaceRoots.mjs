import { access } from 'node:fs/promises'
import { relative, resolve, sep } from 'node:path'

import { expandWorkspacePattern } from './expandWorkspacePattern.mjs'
import { matchesWorkspacePattern } from './matchesWorkspacePattern.mjs'
import { workspacePatterns } from './workspacePatterns.mjs'

/**
 * The member directories of a monorepo, as its package manager lists them: a
 * plain directory (`web`), globs (`packages/*`, `apps/**`), minus the patterns
 * that start with `!`. Only directories with a package.json count, and never
 * the root itself. A repository that declares no workspaces gives an empty
 * list.
 */
export async function workspaceRoots(root) {
  const patterns = (await workspacePatterns(root)).map((pattern) =>
    pattern.replace(/^(!?)(?:\.\/)+/, '$1').replace(/\/+$/, ''),
  )
  const excluded = patterns
    .filter((pattern) => pattern.startsWith('!'))
    .map((pattern) => pattern.slice(1))
  const roots = new Set()
  for (const pattern of patterns) {
    if (pattern.startsWith('!')) continue
    for (const directory of await expandWorkspacePattern(root, pattern)) {
      const path = relative(root, directory).split(sep).join('/')
      if (!path || path.startsWith('../')) continue
      if (excluded.some((out) => matchesWorkspacePattern(out, path))) continue
      const isMember = await access(resolve(directory, 'package.json')).then(
        () => true,
        () => false,
      )
      if (isMember) roots.add(directory)
    }
  }
  return [...roots]
}
