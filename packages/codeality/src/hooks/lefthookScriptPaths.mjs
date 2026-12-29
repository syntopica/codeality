import { join } from 'node:path'

/** Where lefthook looks for a script of a hook, from the repository root. */
export function lefthookScriptPaths(config, hook, name) {
  return [
    config.source_dir ?? '.lefthook',
    config.source_dir_local ?? '.lefthook-local',
  ].map((directory) => join(String(directory), hook, name))
}
