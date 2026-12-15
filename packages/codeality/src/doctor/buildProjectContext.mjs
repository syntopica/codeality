import { resolve } from 'node:path'

import { loadContext } from '../conformance/loadContext.mjs'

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
}) {
  const ctx = {
    repo,
    project: { ...project, abs: resolve(repo.root, project.path) },
    catalogs,
    today,
    lookup,
  }
  if (project.ecosystem === 'npm' && project.adopted) {
    try {
      ctx.npm = await loadContext(ctx.project.abs, catalogs.npm)
    } catch (error) {
      ctx.npmError = error
    }
  }
  return Object.freeze(ctx)
}
