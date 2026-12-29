import { posix, relative } from 'node:path'

import { COVERAGE_THRESHOLDS_BLOCK } from '../conformance/coverageThresholdsBlock.mjs'
import { defaultBranch } from '../git/defaultBranch.mjs'
import { ciWorkflow } from '../scaffold/ciWorkflow.mjs'
import { hasTaduBacklog } from '../scaffold/hasTaduBacklog.mjs'
import { assertPnpm } from './assertPnpm.mjs'
import { inProject } from './inProject.mjs'
import { planActionUpdater } from './planActionUpdater.mjs'
import { runScriptCommand } from './runScriptCommand.mjs'

/**
 * The operations for a finding of a legacy conformance check, from the `fix`
 * object `create-baseline --fix` applies. The edits are the same; what
 * differs is ownership: a script that exists with another value becomes a
 * conflict in the planner instead of being overwritten, and a workflow is
 * only created at the repository root, where GitHub reads it.
 */
export async function operationsFromLegacyFix(finding, ctx) {
  const fix = finding.fix.operation
  const project = ctx.project.path
  const base = { check: finding.id, subject: finding.subject, project }
  const manifest = ctx.npm.manifest
  const file = (path, edit) => [{ ...base, kind: 'file', path, edit }]
  const key = (pointer, value, owned) =>
    file(inProject(project, 'package.json'), {
      type: 'json-set',
      pointer,
      value,
      owned,
    })
  if (fix.kind === 'set-script') {
    return key(['scripts', fix.name], fix.value, false)
  }
  if (fix.kind === 'append-to-script') {
    const current = manifest.scripts?.[fix.name]
    // The checks write `pnpm <script>`; say it the project's way.
    const value = fix.value.replace(/^pnpm ([\w:-]+)$/, (_, script) =>
      runScriptCommand(ctx.manager, script),
    )
    if (current?.split(' && ').includes(value)) return []
    return key(
      ['scripts', fix.name],
      current ? `${current} && ${value}` : value,
      false,
    )
  }
  if (fix.kind === 'set-dependency') {
    const field = manifest.dependencies?.[fix.name]
      ? 'dependencies'
      : 'devDependencies'
    return key([field, fix.name], fix.value, true)
  }
  if (fix.kind === 'set-catalog') {
    const { catalog, name, value } = fix
    const path = posix.join(project, fix.path)
    return file(path, { type: 'catalog-set', catalog, name, value })
  }
  if (fix.kind === 'write-workflow') {
    if (project !== '.') return null
    assertPnpm(ctx.manager, 'the CI workflow')
    return [
      ...file('.github/workflows/ci.yml', {
        type: 'create',
        content: ciWorkflow({
          hasBuild: Boolean(manifest.scripts?.build),
          tadu: await hasTaduBacklog(ctx.repo.root),
          branch: await defaultBranch(ctx.repo.root),
        }),
      }),
      ...((await planActionUpdater(ctx, finding)) ?? []),
    ]
  }
  if (fix.kind === 'insert-coverage-thresholds') {
    return file(relative(ctx.repo.root, fix.path).replaceAll('\\', '/'), {
      type: 'insert-after',
      // The anchor `applyFixes` uses: the one `coverage: {` line of the config.
      pattern: String.raw`\bcoverage\s*:\s*\{\n`,
      content: COVERAGE_THRESHOLDS_BLOCK,
    })
  }
  if (fix.kind === 'insert-after') {
    const path = relative(ctx.repo.root, fix.path).replaceAll('\\', '/')
    return fix.edits.flatMap((edit) =>
      file(path, { type: 'insert-after', ...edit }),
    )
  }
  return null
}
