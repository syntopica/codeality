import { join } from 'node:path'

import type { CommandIo } from '@/commands/CommandIo.js'
import { readHookScripts } from '@/commands/readHookScripts.js'
import { readPackageScripts } from '@/commands/readPackageScripts.js'
import { hookCommands } from '@/inventory/hookCommands.js'
import { scriptsReachedFrom } from '@/inventory/scriptsReachedFrom.js'
import type { HookReach } from '@/model/HookReach.js'
import type { LefthookConfig } from '@/model/LefthookConfig.js'

/** What each git hook runs, read from the lefthook config or .husky and package.json. */
export const hookReaches = (
  io: CommandIo,
  lefthook: LefthookConfig,
): HookReach[] => {
  const scripts = readPackageScripts(io)
  return ['pre-commit', 'pre-push'].map((hook) => {
    const commands = hookCommands(
      hook,
      lefthook.config,
      io.readText(join(io.root, '.husky', hook)),
      readHookScripts(io, lefthook.config, hook),
    )
    return {
      commands,
      hook,
      scripts,
      reached: scriptsReachedFrom(commands, scripts),
    }
  })
}
