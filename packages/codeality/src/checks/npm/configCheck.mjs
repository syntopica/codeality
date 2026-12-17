import { readdir } from 'node:fs/promises'

import { planConfigFile } from '../../install/planConfigFile.mjs'
import { advisoryFindings } from './config/advisoryFindings.mjs'
import { composedFindings } from './config/composedFindings.mjs'
import { jscpdFindings } from './config/jscpdFindings.mjs'
import { measureFindings } from './config/measureFindings.mjs'
import { oxlintFindings } from './config/oxlintFindings.mjs'
import { testAuditFindings } from './config/testAuditFindings.mjs'

/**
 * The configuration of the npm gates, which a wired gate can still run
 * without: each tool config exists and builds on the baseline's, and no
 * project setting is looser than the shared one.
 */
export const configCheck = {
  id: 'npm:config',
  ecosystem: 'npm',
  scope: 'project',
  description:
    'The Prettier, knip, dependency-cruiser, oxlint and commitlint configs exist and build on the baseline ones; jscpd is not looser than the shared config; the coverage provider is declared; a script runs the suite audit where @syntopica/test-quality is declared; no advisory waiver is expired or unexplained.',
  applies: (ctx) => ctx.project.adopted,
  plan: planConfigFile,
  async inspect(ctx) {
    if (ctx.npmError) throw ctx.npmError
    const root = ctx.project.abs
    const input = {
      root,
      // eslint-disable-next-line security/detect-non-literal-fs-filename -- the project directory doctor inspects
      names: await readdir(root),
      manifest: ctx.npm.manifest,
      deps: ctx.npm.deps,
      nested: ctx.project.path !== '.',
      today: ctx.today,
    }
    return [
      ...(await composedFindings(input)),
      ...(await oxlintFindings(input)),
      ...(await jscpdFindings(input)),
      ...measureFindings(input),
      ...testAuditFindings(ctx.npm),
      ...(await advisoryFindings(input)),
    ]
  },
}
