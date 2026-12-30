import { join } from 'node:path'

import type { CommandIo } from '@/commands/CommandIo.js'
import { isShellScript } from '@/inventory/isShellScript.js'
import { lefthookScripts } from '@/inventory/lefthookScripts.js'

/**
 * The text of every shell script file a hook's lefthook config runs, from
 * `<source_dir>/<hook>/`. One that runs in a `root:` starts with the `cd`.
 */
export const readHookScripts = (
  io: CommandIo,
  config: Record<string, unknown>,
  hook: string,
): string[] => {
  const folders = [
    ['source_dir', '.lefthook'],
    ['source_dir_local', '.lefthook-local'],
  ].map(([key = '', fallback = '']) =>
    typeof config[key] === 'string' ? config[key] : fallback,
  )
  return lefthookScripts(config[hook]).flatMap(
    ({ name, runner, directory }) => {
      const text = folders
        .map((folder) => io.readText(join(io.root, folder, hook, name)))
        .find((found) => found !== undefined)
      if (text === undefined || !isShellScript(runner, text)) return []
      return [directory === '.' ? text : `cd '${directory}'\n${text}`]
    },
  )
}
