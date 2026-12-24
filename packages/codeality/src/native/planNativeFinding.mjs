import { posix } from 'node:path'

import { inProject } from '../install/inProject.mjs'
import { compareSemver } from '../versions/compareSemver.mjs'
import { nativeOperations } from './nativeOperations.mjs'
import { NATIVE_TOOLS } from './nativeTools.mjs'
import { planToolUpgrade } from './planToolUpgrade.mjs'
import { readNativePlan } from './readNativePlan.mjs'

const WORKFLOW = /-gate-job-missing$|^py-ci-workflow$/
// What a finding about an absent file calls it.
const FILES = {
  golangci: '.golangci.yml',
  include: 'analysis_options.yaml',
  mypy: 'mypy.ini',
  ruff: 'ruff.toml',
}
const MANIFEST = new Set(['py-tool', 'dart-lints'])

/**
 * The part of the ecosystem's `init` that closes one finding of an adopted
 * project: the CI job, the manifest, or the configuration file the finding
 * names. Anything else `init` would write stays out of the plan, so a
 * waived gap is not filled behind its waiver. Null leaves it to a person.
 */
export async function planNativeFinding(ctx, finding, options) {
  if (finding.severity === 'info') return null
  if (finding.id === 'py-lock') return planToolUpgrade(ctx, finding)
  if (finding.id.endsWith('-pin-outdated')) {
    // The same target as tool:freshness, which reports the pin as well.
    const { tool } = finding.data
    const latest = await ctx.lookup(
      ctx.project.ecosystem,
      tool === 'codeality_lints'
        ? tool
        : NATIVE_TOOLS[ctx.project.ecosystem].name,
    )
    const { from } = finding.data
    let { to } = finding.data
    if (latest.status === 'ok' && compareSemver(latest.version, to) > 0) {
      to = latest.version
    }
    if (compareSemver(to, from) <= 0) return null
    return planToolUpgrade(ctx, { ...finding, data: { ...finding.data, to } })
  }
  const inWorkflows = (path) => path.startsWith('.github/workflows/')
  let wanted
  if (WORKFLOW.test(finding.id)) {
    wanted = ({ path }) => inWorkflows(path)
  } else if (MANIFEST.has(finding.id)) {
    wanted = ({ path }) => /(?:pyproject\.toml|pubspec\.yaml)$/.test(path)
  } else if (finding.id.endsWith(':config')) {
    const named = new Set(
      finding.evidence.map(({ path }) =>
        posix.normalize(inProject(ctx.project.path, path)),
      ),
    )
    // A conflict says no more than the finding did: the file differs.
    wanted = ({ path, disposition }) =>
      disposition !== 'conflict' &&
      !inWorkflows(path) &&
      (named.has(path) ||
        path ===
          inProject(
            ctx.project.path,
            FILES[finding.subject] ?? finding.subject ?? '',
          ))
  } else {
    return null
  }
  const plan = await readNativePlan(ctx, options)
  return nativeOperations(ctx, finding, plan.filter(wanted))
}
