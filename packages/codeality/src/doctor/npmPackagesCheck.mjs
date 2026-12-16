import { planMissingPackage } from '../install/planMissingPackage.mjs'
import { collectWorkspaceDeps } from '../legacy/collectWorkspaceDeps.mjs'
import { extendsGeneratedTsConfig } from '../legacy/extendsGeneratedTsConfig.mjs'
import { missingBaseline } from '../legacy/missingBaseline.mjs'
import { TSCONFIG_PACKAGE } from '../legacy/tsconfigPackage.mjs'
import { REPOSITORY_PACKAGES } from '../npm/repositoryPackages.mjs'
import { collectDeps } from '../scaffold/collectDeps.mjs'

/**
 * Every required baseline package is declared, in the root or a workspace.
 * The same test `create-baseline --check` runs first; there a missing
 * package ends the run, here it is one finding per package and every other
 * check still runs.
 */
export const npmPackagesCheck = {
  id: 'npm:packages',
  ecosystem: 'npm',
  scope: 'project',
  description:
    'Each package of the npm catalog is declared by the project root or one of its workspaces (`@syntopica/tsconfig` is not required where the tsconfig extends a framework-generated one; lefthook and commitlint are required at the repository root only).',
  applies: (ctx) => ctx.project.adopted,
  plan: planMissingPackage,
  async inspect(ctx) {
    if (ctx.npmError) throw ctx.npmError
    const root = ctx.project.abs
    const versions = ctx.catalogs.npm
    const deps = {
      ...(await collectWorkspaceDeps(root)),
      ...collectDeps(ctx.npm.manifest),
    }
    const generatedTsConfig = await extendsGeneratedTsConfig(root)
    const names = Object.keys(versions).filter(
      (name) =>
        (name !== TSCONFIG_PACKAGE || !generatedTsConfig) &&
        (ctx.project.path === '.' || !REPOSITORY_PACKAGES.has(name)),
    )
    return missingBaseline(deps, names).map((name) => ({
      id: 'npm:packages',
      subject: name,
      level: 'error',
      message: `${name} is not declared`,
      expected: versions[name],
      evidence: [{ path: 'package.json', line: null }],
      detail: `pnpm add -D ${name}@${versions[name]}`,
    }))
  },
}
