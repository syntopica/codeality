import type { ScriptCall } from '@/inventory/ScriptCall.js'
import { scriptCallsIn } from '@/inventory/scriptCallsIn.js'
import { walkShell } from '@/inventory/walkShell.js'

/**
 * Every package script call the commands reach, following scripts that call
 * scripts. The same script called with other arguments is another call. A
 * script is not followed inside itself: its arguments could grow without end.
 */
export const scriptCalls = (
  commands: string[],
  scripts: Record<string, string>,
): ScriptCall[] => {
  const reached = new Map<string, ScriptCall>()
  const pending = commands.map((command) => ({
    command,
    callers: [] as string[],
  }))
  for (let next = pending.pop(); next; next = pending.pop()) {
    const { command, callers } = next
    const calls = walkShell(command).steps.flatMap((step) =>
      scriptCallsIn(step, scripts),
    )
    for (const call of calls) {
      const key = JSON.stringify(call)
      if (callers.includes(call.name) || reached.has(key)) continue
      reached.set(key, call)
      pending.push({
        command: call.command,
        callers: [...callers, call.name],
      })
    }
  }
  return [...reached.values()]
}
