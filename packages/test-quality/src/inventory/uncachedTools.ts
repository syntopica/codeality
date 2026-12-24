import { isUncached } from '@/inventory/isUncached.js'
import { toolCall } from '@/inventory/toolCall.js'

/** ESLint and Prettier runs of a script or hook command that ask for no cache. */
export const uncachedTools = (
  command: string,
  scripts: Record<string, string>,
): string[] => {
  const tools = command.split(/&&|\|\||[;&|\n]/).flatMap((part) => {
    const call = toolCall(part)
    if (call === undefined || !isUncached(call)) return []
    // `pnpm eslint` runs the package script of that name, read on its own.
    return call.byName && scripts[call.tool] !== undefined ? [] : [call.tool]
  })
  return [...new Set(tools)]
}
