import { ciEntrypoints } from '../conformance/ciEntrypoints.mjs'
import { expandScripts } from '../conformance/expandScripts.mjs'

/**
 * The traced CI steps that run in an npm project's directory, each with the
 * package scripts it reaches (`names`) and its own command followed by
 * their expanded text (`text`).
 */
export function projectSteps(ctx) {
  const { scripts, runners } = ctx.npm
  const here = (dir) =>
    (dir ?? '.').replace(/^\.\//, '').replace(/\/$/, '') || '.'
  return ctx.ci.commands
    .filter((command) => here(command.workingDirectory) === ctx.project.path)
    .map((command) => {
      const entries = ciEntrypoints(
        [{ name: command.workflow, text: command.text }],
        scripts,
      )
      const { names, text } = expandScripts(scripts, entries, runners)
      return { command, names, text: `${command.text}\n${text}` }
    })
}
