import { affectedArgs } from '@/affected/affectedArgs.js'
import { affectedHeadline } from '@/affected/affectedHeadline.js'
import { affectedOutcome } from '@/affected/affectedOutcome.js'
import { planAffected } from '@/affected/planAffected.js'
import { readAffectedConfig } from '@/affected/readAffectedConfig.js'
import { suiteWideFiles } from '@/affected/suite/suiteWideFiles.js'
import { untracedLines } from '@/affected/untracedLines.js'
import type { CommandIo } from '@/commands/CommandIo.js'
import { ConfigError } from '@syntopica/gate-kit/ConfigError'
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
    staged: { type: 'boolean' },
  })
  const staged = values['staged'] === true
  if (staged && values['base'] !== undefined) {
    throw new ConfigError(
      '--staged compares the index with HEAD; it cannot be combined with --base',
    )
  }
  // git reports real paths, so a root through a symlink would match none.
  const root = io.realPath(io.root)
  const base = typeof values['base'] === 'string' ? values['base'] : 'HEAD'
  const scope = staged ? 'in the index' : `since ${base}`
  const changed = io.changedFiles(root, base, staged)
  const config = readAffectedConfig(io)
  const suiteWide = suiteWideFiles(
    changed.map(({ path }) => path),
    io,
    root,
  )
  const plan = planAffected(changed, config, root, suiteWide)
  const untraced = untracedLines(plan, root)
  if (untraced !== '') io.stdout(untraced)
  if (plan.kind === 'none') {
    io.stdout(
      plan.removed
        ? `affected: every module changed ${scope} was deleted; no test run\n`
        : `affected: no module changed ${scope}; no test run\n`,
    )
    return ExitCode.OK
  }
  const args = affectedArgs(plan, positionals)
  io.stdout(affectedHeadline(plan, scope))
  if (values['plan'] === true) {
    io.stdout(`vitest ${args.join(' ')}\n`)
    return ExitCode.OK
  }
  const run = await io.runVitestSelected(root, args)
  if (run.exitCode !== 0) return ExitCode.FINDINGS
  io.stdout(affectedOutcome(plan, run, root))
  return ExitCode.OK
}
