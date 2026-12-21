import { SECRET_SCAN } from './secretScanPattern.mjs'

/**
 * The traced CI steps that scan for secrets from a directory above an npm
 * project. One scan reads the whole tree below it, so the project needs none
 * of its own. A step elsewhere, or one that only installs gitleaks, is left out.
 */
export function secretScanSteps(ctx) {
  const project = ctx.project.path
  return ctx.ci.commands
    .filter((command) => {
      const dir =
        (command.workingDirectory ?? '.')
          .replace(/^\.\//, '')
          .replace(/\/$/, '') || '.'
      return dir === '.' ? project !== '.' : project.startsWith(`${dir}/`)
    })
    .filter((command) => SECRET_SCAN.test(command.text))
    .map((command) => ({
      command,
      names: new Set(['secrets:check']),
      text: command.text,
    }))
}
