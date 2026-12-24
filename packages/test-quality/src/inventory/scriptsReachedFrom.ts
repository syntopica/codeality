import { scriptCalls } from '@/inventory/scriptCalls.js'

/** The name of every package script a command reaches, once each. */
export const scriptsReachedFrom = (
  commands: string[],
  scripts: Record<string, string>,
): string[] => [
  ...new Set(scriptCalls(commands, scripts).map(({ name }) => name)),
]
