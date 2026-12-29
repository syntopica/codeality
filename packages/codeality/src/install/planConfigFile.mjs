import { collectDeps } from '../scaffold/collectDeps.mjs'
import { hasTaduBacklog } from '../scaffold/hasTaduBacklog.mjs'
import { assertPnpm } from './assertPnpm.mjs'
import { inProject } from './inProject.mjs'
import { planConfigPackages } from './planConfigPackages.mjs'
import { planTestAudit } from './planTestAudit.mjs'
import { planWiringFiles } from './planWiringFiles.mjs'
import { profileFor } from './profileFor.mjs'
import { readConfigTemplate } from './readConfigTemplate.mjs'

/**
 * A missing tool config is created as adoption would create it, with the
 * packages it imports, and a missing suite audit gets its script. A config
 * that exists and does not build on the baseline's is the project's own: null,
 * so it stays with a person.
 */
export async function planConfigFile(ctx, finding, { profile } = {}) {
  if (finding.data?.testAudit) return planTestAudit(ctx, finding)
  const create = finding.data?.create
  if (!create) return null
  const project = ctx.project.path
  const base = { check: finding.id, subject: finding.subject, project }
  const deps = collectDeps(ctx.npm.manifest)
  const { framework, template } = profileFor(deps, profile)
  const wiring = await planWiringFiles(
    {
      root: ctx.repo.root,
      project,
      framework: framework ?? 'ts-package',
      tadu: await hasTaduBacklog(ctx.repo.root),
    },
    base,
  )
  const path = inProject(project, create)
  const planned = wiring.filter((operation) => operation.path === path)
  if (!planned.length) {
    const content = await readConfigTemplate(
      template ?? 'ts-package',
      create,
      ctx.project.abs,
    )
    if (content === null) return null
    planned.push({
      ...base,
      kind: 'file',
      path,
      edit: { type: 'create', content },
    })
  }
  if (/\bpnpm\b/.test(planned[0].edit.content)) {
    assertPnpm(ctx.manager, create)
  }
  const packages = await planConfigPackages(
    {
      template: template ?? 'ts-package',
      file: create,
      content: planned[0].edit.content,
      deps,
      catalog: ctx.catalogs.npm,
    },
    base,
  )
  return [...planned, ...packages]
}
