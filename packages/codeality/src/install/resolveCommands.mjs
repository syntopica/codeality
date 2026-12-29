import { compareOperations } from './compareOperations.mjs'
import { findPackageManager } from './findPackageManager.mjs'
import { isWorkspaceRoot } from './isWorkspaceRoot.mjs'
import { isYarnClassic } from './isYarnClassic.mjs'
import { managerCommand } from './managerCommand.mjs'

/**
 * Gives each planned command its argv. A project with no package manager, or
 * with the lockfiles of two, gets none: its findings move to `manual`
 * instead of a command run with a guessed tool.
 */
export async function resolveCommands(root, plan) {
  const commands = []
  const manual = [...plan.manual]
  for (const command of plan.commands) {
    // A command of another ecosystem comes with its argv.
    const own = command.operations[0]?.argv
    if (own) {
      commands.push({ ...command, argv: own })
      continue
    }
    const manager = await findPackageManager(root, command.project)
    const classic =
      manager.name === 'yarn' &&
      (await isYarnClassic(root, command.project, manager.version))
    const name = classic ? 'yarn-classic' : manager.name
    const argv =
      name && !manager.conflicting.length
        ? managerCommand(name, command, {
            workspaceRoot: await isWorkspaceRoot(root, command.project, name),
          })
        : null
    if (argv) {
      commands.push({ ...command, argv })
      continue
    }
    for (const operation of command.operations) {
      manual.push({
        check: operation.check,
        subject: operation.subject,
        project: operation.project,
        text: `no single package manager detected for ${command.action}${
          command.packages.length ? ` ${command.packages.join(' ')}` : ''
        }`,
      })
    }
  }
  return { ...plan, commands, manual: manual.sort(compareOperations) }
}
