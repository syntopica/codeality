import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { doctorRepository } from '../doctor/doctorRepository.mjs'
import { buildPlan } from './buildPlan.mjs'
import { findPnpmfile } from './findPnpmfile.mjs'
import { leaveToPerson } from './leaveToPerson.mjs'
import { operationsFromLegacyFix } from './operationsFromLegacyFix.mjs'
import { resolveCommands } from './resolveCommands.mjs'

/**
 * Runs `doctor` over one repository and plans what would close its open
 * findings: a check's own `plan(ctx, finding, { profile })`, the legacy
 * `fix` of a conformance check, or nothing (manual). A planner that throws
 * makes its finding manual with the error as the text; so is a finding no
 * check produced (a problem in baseline.exceptions.json). Writes nothing to the
 * repository: `run` only asks an ecosystem's own `init --check` for its plan.
 * A repository where pnpm loads a pnpmfile gets a plan with manual lines only.
 * Returns
 * `{ result, plan }`.
 */
export async function planRepository(repo, { profile, run, ...options }) {
  const collected = []
  const result = await doctorRepository(repo, {
    ...options,
    focus: repo.focus,
    async onOpen(check, ctx, finding) {
      try {
        const operations = check.plan
          ? await check.plan(ctx, finding, { profile, run })
          : finding.fix.kind === 'auto' && ctx.npm
            ? await operationsFromLegacyFix(finding, ctx)
            : null
        collected.push({ finding, operations })
      } catch (error) {
        collected.push({
          finding: { ...finding, fix: { kind: 'manual', text: error.message } },
          operations: null,
        })
      }
    },
  })
  // Findings about the exception files themselves (expired, no reason,
  // unused) come from no check, so no onOpen saw them: a person edits those.
  const seen = new Set(collected.map(({ finding }) => finding))
  for (const finding of result.findings) {
    if (finding.status === 'open' && !seen.has(finding)) {
      // The fix text alone ("renew or remove it") does not say what is wrong.
      const text = [finding.actual, finding.fix?.text]
        .filter(Boolean)
        .join('. ')
      collected.push({
        finding: { ...finding, fix: { kind: 'manual', text } },
        operations: null,
      })
    }
  }
  const read = async (path) => {
    try {
      // eslint-disable-next-line security/detect-non-literal-fs-filename -- a planned path inside the repository
      return await readFile(resolve(repo.root, path), 'utf8')
    } catch (error) {
      if (error.code === 'ENOENT') return null
      throw error
    }
  }
  const plan = await resolveCommands(
    repo.root,
    await buildPlan({ collected, read }),
  )
  for (const { path, ecosystem } of result.projects) {
    if (ecosystem !== 'npm') continue
    const pnpmfile = await findPnpmfile(repo.root, path)
    if (pnpmfile) return { result, plan: leaveToPerson(plan, pnpmfile) }
  }
  return { result, plan }
}
