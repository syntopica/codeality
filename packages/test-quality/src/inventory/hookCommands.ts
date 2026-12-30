import { inDirectory } from '@/inventory/inDirectory.js'
import { lefthookRuns } from '@/inventory/lefthookRuns.js'
import { shellCommands } from '@/inventory/shellCommands.js'
import { walkShell } from '@/inventory/walkShell.js'

/**
 * The commands a git hook runs, from a lefthook config (every `run` under the
 * hook, in `commands`, `jobs` and nested groups), its script files, or a husky
 * script. A line
 * after a `cd` to another directory names that directory itself, because each
 * line is read on its own later.
 */
export const hookCommands = (
  hook: string,
  lefthook: Record<string, unknown>,
  husky: string | undefined,
  files: string[] = [],
): string[] =>
  [husky ?? '', ...lefthookRuns(hook, lefthook), ...files].flatMap((script) => {
    const lines = shellCommands(script)
    return lines.map((line, at) =>
      inDirectory(walkShell(lines.slice(0, at).join('\n')).directory, line),
    )
  })
