import { relative } from 'node:path'

import { affectedArgs } from '@/affected/affectedArgs.js'
import { affectedHeadline } from '@/affected/affectedHeadline.js'
import { affectedOutcome } from '@/affected/affectedOutcome.js'
import { planAffected } from '@/affected/planAffected.js'
import { readAffectedConfig } from '@/affected/readAffectedConfig.js'
import type { CommandIo } from '@/commands/CommandIo.js'
import { ExitCode } from '@syntopica/gate-kit/ExitCode'
import { parseCommandArgs } from '@syntopica/gate-kit/parseCommandArgs'

/**
 * The inner-loop test run: the tests the changed files can reach, or the whole
 * suite when a change can reach every test. It never stands in for the full
 * gate, and says so, so a quick pass is not reported as the gate passing.
 */
export const affectedCommand = async (
  argv: string[],
  io: CommandIo,
): Promise<number> => {
  const { values, positionals } = parseCommandArgs(argv, {
    base: { type: 'string' },
    plan: { type: 'boolean' },
  })
  // git reports real paths, so a root through a symlink would match none.
  const root = io.realPath(io.root)
  const base = typeof values['base'] === 'string' ? values['base'] : 'HEAD'
  const changed = io.changedFiles(root, base)
  const plan = planAffected(changed, readAffectedConfig(io), root)
  if (plan.kind !== 'full' && plan.ignored.length > 0) {
    const ignored = plan.ignored.map((path) => relative(root, path))
    io.stdout(`not traced by the module graph: ${ignored.join(', ')}\n`)
  }
  if (plan.kind === 'none') {
    io.stdout(`affected: no module changed since ${base}; no test run\n`)
    return ExitCode.OK
  }
  const args = affectedArgs(plan, positionals)
  io.stdout(affectedHeadline(plan, base))
  if (values['plan'] === true) {
    io.stdout(`vitest ${args.join(' ')}\n`)
    return ExitCode.OK
  }
  const run = await io.runVitestSelected(root, args)
  if (run.exitCode !== 0) return ExitCode.FINDINGS
  io.stdout(affectedOutcome(plan, run, root))
  return ExitCode.OK
}
