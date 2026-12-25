import { ciEntrypoints } from '../conformance/ciEntrypoints.mjs'
import { expandScripts } from '../conformance/expandScripts.mjs'
import { readHookCommand } from '../hooks/readHookCommand.mjs'
import { readLefthookCommands } from '../hooks/readLefthookCommands.mjs'

/**
 * Each lefthook pre-push command as a step, in the shape `projectSteps` gives
 * the CI ones: the package scripts it reaches (`names`) and its own command,
 * the shell script it names included, followed by their text (`text`).
 */
export async function prePushSteps(ctx) {
  const { scripts, runners } = ctx.npm
  const hooks = await readLefthookCommands(ctx.repo.root)
  const steps = []
  for (const run of hooks?.['pre-push'] ?? []) {
    const command = await readHookCommand(ctx.repo.root, run)
    const entries = ciEntrypoints(
      [{ name: 'pre-push', text: command }],
      scripts,
    )
    const { names, text } = expandScripts(scripts, entries, runners)
    steps.push({
      command: { automatic: true, enforcing: true },
      names,
      text: `${command}\n${text}`,
    })
  }
  return steps
}
