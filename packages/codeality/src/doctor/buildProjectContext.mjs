import { resolve } from 'node:path'

import { parseWorkflow } from '../ci/parseWorkflow.mjs'
import { traceWorkflows } from '../ci/traceWorkflows.mjs'
import { loadContext } from '../conformance/loadContext.mjs'
import { readLocalActions } from '../conformance/readLocalActions.mjs'
import { readWorkflows } from '../conformance/readWorkflows.mjs'
import { originDefaultBranch } from '../git/originDefaultBranch.mjs'
import { findPackageManager } from '../install/findPackageManager.mjs'

/**
 * The snapshot every check of one project reads, built once. The legacy npm
 * context is loaded here so its dozen file reads happen once rather than per
 * check; a project whose package.json cannot be read keeps the error, and
 * each npm check that needs it reports `unknown` instead of crashing the run.
 */
export async function buildProjectContext({
  repo,
  project,
  catalogs,
  today,
  lookup,
  waivers = [],
}) {
  const ctx = {
    repo,
    project: { ...project, abs: resolve(repo.root, project.path) },
    catalogs,
    today,
    lookup,
    // Read by migration predicates: a waiver of migration:<id> is the
    // manual receipt for that record.
    waivers,
  }
  // What install renders commands for; adoption needs it too, so it is read
  // for a project that has not adopted yet.
  if (project.ecosystem === 'npm') {
    ctx.manager = (await findPackageManager(repo.root, project.path)).name
  }
  if (project.ecosystem === 'npm' && project.adopted) {
    try {
      ctx.npm = await loadContext(ctx.project.abs, catalogs.npm)
    } catch (error) {
      ctx.npmError = error
    }
    // CI belongs to the repository: its workflows live at the git root,
    // whatever directory the project is in.
    try {
      const workflows = await readWorkflows(repo.root)
      const actions = await readLocalActions(repo.root, workflows)
      ctx.ci = traceWorkflows(
        workflows.map((workflow) => parseWorkflow(workflow)),
        actions.map((action) => parseWorkflow(action)),
        await originDefaultBranch(repo.root),
      )
    } catch (error) {
      ctx.ciError = error
    }
  }
  return Object.freeze(ctx)
}
