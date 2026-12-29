import { relative, resolve, sep } from 'node:path'

import { detectProjects } from '../discovery/detectProjects.mjs'
import { buildProjectContext } from './buildProjectContext.mjs'
import { judgeableWaivers } from './judgeableWaivers.mjs'
import { loadWaivers } from './loadWaivers.mjs'
import { noProjectFindings } from './noProjectFindings.mjs'
import { checksFor } from './registry.mjs'
import { runChecks } from './runChecks.mjs'
import { toFinding } from './toFinding.mjs'
import { unusedWaivers } from './unusedWaivers.mjs'

/**
 * Every check for one repository: its projects (narrowed to `focus`, paths
 * inside it, when given) and the repository-level findings. Returns
 * `{ name, projects: [{ path, ecosystem, adopted, findings }], findings }`,
 * where the top-level `findings` are the repository's own.
 */
export async function doctorRepository(
  repo,
  { catalogs, today, only, focus, lookup, onOpen },
) {
  const all = await detectProjects(repo.root)
  const focused = (focus ?? []).map((path) =>
    relative(repo.root, resolve(path)),
  )
  const inFocus = (path) => {
    const project = path === '.' ? '' : path
    return (
      !focused.length ||
      focused.some(
        (rel) =>
          !rel ||
          !project ||
          rel === project ||
          rel.startsWith(project + sep) ||
          project.startsWith(rel + sep),
      )
    )
  }
  const projects = all.filter((project) => inFocus(project.path))
  const selected = (check) =>
    check.id === only ||
    (!check.onDemand && (!only || check.ecosystem === only))
  const { waivers, findings: exceptionFindings } = await loadWaivers(
    repo.root,
    projects.map((project) => project.path),
    today,
  )
  const results = []
  for (const project of projects) {
    const ctx = await buildProjectContext({
      repo,
      project,
      catalogs,
      today,
      lookup,
      waivers,
    })
    const findings = await runChecks(
      checksFor(project.ecosystem).filter(selected),
      ctx,
      {
        scope: {
          repo: repo.name,
          project: project.path,
          ecosystem: project.ecosystem,
        },
        waivers,
        onOpen,
      },
    )
    results.push({ ...project, findings })
  }
  const repoScope = { repo: repo.name, project: '.', ecosystem: 'repo' }
  // Hooks and other repository-level checks run once per repository, and
  // only where something adopted the baseline.
  const repositoryFindings = await runChecks(
    checksFor('repo').filter(selected),
    Object.freeze({
      repo,
      catalogs,
      today,
      lookup,
      adopted: all.some((project) => project.adopted),
    }),
    { scope: repoScope, waivers, onOpen },
  )
  const projectFindings = [
    ...results.flatMap((result) => result.findings),
    ...repositoryFindings,
  ]
  const findings = [
    ...repositoryFindings,
    ...noProjectFindings(projects).map((finding) =>
      toFinding(finding, repoScope),
    ),
    ...exceptionFindings.map(({ path, finding }) =>
      toFinding(finding, { ...repoScope, project: path }),
    ),
    ...(only
      ? []
      : unusedWaivers(
          judgeableWaivers(waivers, {
            findings: projectFindings,
            skippedIds: checksFor('repo')
              .filter((check) => check.onDemand)
              .map((check) => check.id),
            projectPaths: projects.map((project) => project.path),
            narrowed: projects.length < all.length,
          }),
          projectFindings,
        ).map((finding) => toFinding(finding, repoScope))),
  ]
  return { name: repo.name, projects: results, findings }
}
