import { scriptCalls } from '@/inventory/scriptCalls.js'
import { uncachedTools } from '@/inventory/uncachedTools.js'
import type { Finding } from '@/model/Finding.js'
import type { HookReach } from '@/model/HookReach.js'

/**
 * Lint and format steps a git hook runs without a cache, in the hook's own
 * commands or in a script they reach, read with the arguments of each call. A
 * hook repeats work the author usually
 * just did, so a warm cache turns minutes into seconds (ESLint 175 s cold, 6 s
 * warm in one project). Hosted CI is not flagged: running cold there catches
 * typed rules a cache left stale.
 */
export const uncachedHookLint = ({
  hook,
  commands = [],
  scripts,
}: HookReach): Finding[] => {
  const evidence = [
    ...commands.map((command) => [command, command] as const),
    ...scriptCalls(commands, scripts).map(
      ({ name, command }) => [name, command] as const,
    ),
  ].flatMap(([label, command]) =>
    uncachedTools(command, scripts).map(
      (tool) => `${label}: ${tool} without --cache`,
    ),
  )
  if (evidence.length === 0) return []
  return [
    {
      rule: 'uncached-hook-lint',
      severity: 'error',
      message: `the ${hook} hook runs lint or format steps with no cache`,
      evidence: [...new Set(evidence)],
    },
  ]
}
