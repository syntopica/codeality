import { access } from 'node:fs/promises'
import { resolve } from 'node:path'

import { compareOperations } from './compareOperations.mjs'
import { findPackageManager } from './findPackageManager.mjs'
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
    let workspaceRoot = true
    try {
      await access(resolve(root, command.project, 'pnpm-workspace.yaml'))
    } catch {
      workspaceRoot = false
    }
    const argv =
      manager.name && !manager.conflicting.length
        ? managerCommand(manager.name, command, { workspaceRoot })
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
