import { access } from 'node:fs/promises'
import { resolve } from 'node:path'

import { satisfies } from 'semver'

import { findPackageManager } from './findPackageManager.mjs'
import { inProject } from './inProject.mjs'
import { pnpmWorkspaceDirectory } from './pnpmWorkspaceDirectory.mjs'

/**
 * lefthook installs the hooks from its install script, and pnpm 11 fails a
 * clean install over a script nobody allowed or refused. `install` adds
 * packages with `--ignore-scripts`, so only CI would notice.
 *
 * pnpm reads `allowBuilds` from 10.26, and some older 10 releases fail on every
 * command when pnpm-workspace.yaml lists no `packages`, so for those the file
 * is not created. pnpm 9 runs install scripts and needs nothing.
 */
export async function planAllowedBuild(root, base) {
  const { name, version } = await findPackageManager(root, base.project)
  if (name !== 'pnpm') return []
  // A file in a workspace member would make that member a root of its own.
  const directory = await pnpmWorkspaceDirectory(root, base.project)
  const path = inProject(directory, 'pnpm-workspace.yaml')
  const present = await access(resolve(root, path)).then(
    () => true,
    () => false,
  )
  if (!present && version && satisfies(version, '<10.26.0')) {
    return satisfies(version, '<10.0.0')
      ? []
      : [
          {
            ...base,
            kind: 'manual',
            text: `pnpm ${version} does not read allowBuilds. By hand: add "lefthook" to pnpm.onlyBuiltDependencies in package.json`,
          },
        ]
  }
  return [
    {
      ...base,
      kind: 'file',
      path,
      edit: {
        type: 'allow-build',
        content: 'lefthook: true',
        name: 'lefthook',
      },
    },
  ]
}
