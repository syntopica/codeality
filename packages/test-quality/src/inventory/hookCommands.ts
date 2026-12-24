import { lefthookRuns } from '@/inventory/lefthookRuns.js'
import { shellCommands } from '@/inventory/shellCommands.js'

/**
 * The commands a git hook runs, from `lefthook.yml` (every `run` under the
 * hook, in `commands`, `jobs` and nested groups) or a husky script.
 */
export const hookCommands = (
  hook: string,
  lefthook: string | undefined,
  husky: string | undefined,
): string[] =>
  [husky ?? '', ...lefthookRuns(hook, lefthook ?? '')].flatMap(shellCommands)
