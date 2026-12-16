import { ciEntrypoints } from '../conformance/ciEntrypoints.mjs'
import { expandScripts } from '../conformance/expandScripts.mjs'
import { memberScripts } from '../conformance/memberScripts.mjs'

/**
 * The traced CI steps that run in an npm project's directory, each with the
 * package scripts it reaches (`names`), those of its workspace members
 * included, and its own command followed by their expanded text (`text`).
 */
export function projectSteps(ctx) {
  const { scripts, runners, members } = ctx.npm
  const here = (dir) =>
    (dir ?? '.').replace(/^\.\//, '').replace(/\/$/, '') || '.'
  return ctx.ci.commands
    .filter((command) => here(command.workingDirectory) === ctx.project.path)
    .map((command) => {
      const entries = ciEntrypoints(
        [{ name: command.workflow, text: command.text }],
        scripts,
      )
      const expanded = expandScripts(scripts, entries, runners)
      const text = `${command.text}\n${expanded.text}`
      const names = new Set([
        ...expanded.names,
        ...memberScripts(text, members),
      ])
      return { command, names, text }
    })
}
