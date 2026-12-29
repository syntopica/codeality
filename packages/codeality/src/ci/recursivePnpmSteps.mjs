import { ciEntrypoints } from '../conformance/ciEntrypoints.mjs'
import { expandScripts } from '../conformance/expandScripts.mjs'

/**
 * The traced CI steps in a directory above an npm project that run pnpm
 * recursively or filtered (`pnpm -r lint`, `pnpm --filter ./web knip`), each
 * with the project's own scripts the step names (`names`) and their expanded
 * text (`text`), like `projectSteps`. Whether pnpm counts the project as a
 * workspace member is not read, so such a step proves nothing on its own.
 */
export function recursivePnpmSteps(ctx) {
  const { scripts, runners } = ctx.npm
  const here = (dir) =>
    (dir ?? '.').replace(/^\.\//, '').replace(/\/$/, '') || '.'
  const project = ctx.project.path
  const flags =
    /\bpnpm((?:\s+(?:-r|--recursive|--filter(?:=|\s+)\S+|-F\s+\S+|--parallel|--stream|--if-present|--no-bail|-s|--silent))+)/g
  return ctx.ci.commands
    .filter((command) => {
      const dir = here(command.workingDirectory)
      return dir === '.' ? project !== '.' : project.startsWith(`${dir}/`)
    })
    .filter((command) =>
      [...command.text.matchAll(flags)].some((match) =>
        /\s(?:-r|--recursive|--filter|-F)\b/.test(match[1]),
      ),
    )
    .map((command) => {
      const plain = command.text.replace(flags, 'pnpm')
      const entries = ciEntrypoints(
        [{ name: command.workflow, text: plain }],
        scripts,
      )
      const { names, text } = expandScripts(scripts, entries, runners)
      return { command, names, text: `${command.text}\n${text}` }
    })
}
