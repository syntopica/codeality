import { isUncached } from '@/inventory/isUncached.js'
import { toolCall } from '@/inventory/toolCall.js'
import { walkShell } from '@/inventory/walkShell.js'

/** ESLint and Prettier runs of a script or hook command that ask for no cache. */
export const uncachedTools = (
  command: string,
  scripts: Record<string, string>,
): string[] => {
  const tools = walkShell(command).steps.flatMap(({ text, directory }) => {
    const call = toolCall(text)
    if (call === undefined || !isUncached(call)) return []
    // `pnpm eslint` runs the package script of that name, read on its own. In
    // another directory the root's scripts say nothing about it.
    return call.byName && directory === '.' && scripts[call.tool] !== undefined
      ? []
      : [call.tool]
  })
  return [...new Set(tools)]
}
