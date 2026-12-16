import { findPackageManager } from './findPackageManager.mjs'
import { inProject } from './inProject.mjs'

/**
 * lefthook installs the hooks from its install script, and pnpm 11 fails a
 * clean install over a script nobody allowed or refused. `install` adds
 * packages with `--ignore-scripts`, so only CI would notice.
 */
export async function planAllowedBuild(root, base) {
  const { name } = await findPackageManager(root, base.project)
  if (name !== 'pnpm') return []
  return [
    {
      ...base,
      kind: 'file',
      path: inProject(base.project, 'pnpm-workspace.yaml'),
      edit: {
        type: 'allow-build',
        content: 'lefthook: true',
        name: 'lefthook',
      },
    },
  ]
}
