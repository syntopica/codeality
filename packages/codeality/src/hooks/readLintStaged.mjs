import { readProjectFile } from '../config/readProjectFile.mjs'
import { LINT_STAGED_CONFIG_NAMES } from './lintStagedConfigNames.mjs'
import { parseHookConfig } from './parseHookConfig.mjs'

/**
 * The commands lint-staged runs on staged files, from the config at the
 * repository root: `{ commands, unread }`. A config that is code is never
 * loaded: its text is the only command, enough to see that it names a tool,
 * and `unread` names the file, because it can also build the command.
 */
export async function readLintStaged(repoRoot) {
  const commandsOf = (config) =>
    Object.values(config ?? {})
      .flat()
      .filter((command) => typeof command === 'string')
  const manifest = await readProjectFile(repoRoot, 'package.json')
  const own = manifest && parseHookConfig('package.json', manifest)
  if (own?.['lint-staged']) {
    return { commands: commandsOf(own['lint-staged']), unread: null }
  }
  for (const name of LINT_STAGED_CONFIG_NAMES) {
    const text = await readProjectFile(repoRoot, name)
    if (text === null) continue
    if (/\.[cm]?[jt]s$/.test(name)) return { commands: [text], unread: name }
    try {
      return { commands: commandsOf(parseHookConfig(name, text)), unread: null }
    } catch {
      return { commands: [], unread: name }
    }
  }
  return { commands: [], unread: 'the lint-staged config' }
}
