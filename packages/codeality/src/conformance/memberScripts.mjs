import { expandScripts } from './expandScripts.mjs'
import { taskCalls } from './taskCalls.mjs'

/**
 * The scripts a command runs in the workspace members below it (`pnpm -r`,
 * `npm --workspaces`, `yarn workspaces foreach`, `turbo`, `nx run-many`), followed
 * through each member's own scripts. Only what every member that has the
 * named script reaches counts, so one unwired package keeps the gate open.
 */
export function memberScripts(text, members = []) {
  const names = new Set()
  for (const { task, members: inMembers } of taskCalls(text)) {
    if (!inMembers) continue
    const reached = members
      .filter((scripts) => Object.hasOwn(scripts, task))
      .map((scripts) => expandScripts(scripts, [task]).names)
    for (const name of reached[0] ?? []) {
      if (reached.every((other) => other.has(name))) names.add(name)
    }
  }
  return names
}
