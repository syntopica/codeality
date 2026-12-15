import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { doctorRepository } from '../doctor/doctorRepository.mjs'
import { buildPlan } from './buildPlan.mjs'
import { operationsFromLegacyFix } from './operationsFromLegacyFix.mjs'
import { resolveCommands } from './resolveCommands.mjs'

/**
 * Runs `doctor` over one repository and plans what would close its open
 * findings: a check's own `plan(ctx, finding, { profile })`, the legacy
 * `fix` of a conformance check, or nothing (manual). A planner that throws
 * makes its finding manual with the error as the text. Read-only. Returns
 * `{ result, plan }`.
 */
export async function planRepository(repo, { profile, ...options }) {
  const collected = []
  const result = await doctorRepository(repo, {
    ...options,
    focus: repo.focus,
    async onOpen(check, ctx, finding) {
      try {
        const operations = check.plan
          ? await check.plan(ctx, finding, { profile })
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
  return { result, plan }
}
