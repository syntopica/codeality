import { expandScripts } from './expandScripts.mjs'

// `pnpm -r run lint`, `pnpm --filter './apps/*' lint`: the script each
// workspace member runs. `exec` and `install` are not scripts.
const RECURSIVE =
  /\bpnpm((?:\s+(?:-r|--recursive|--filter(?:=|\s+)\S+|-F\s+\S+|--parallel|--stream|--if-present|--no-bail|--workspace-concurrency(?:=|\s+)\d+))+)\s+(?:run\s+)?(?!exec\b|install\b)([a-z][\w:-]*)/g

/**
 * The scripts a command runs in the workspace members below it, followed
 * through each member's own scripts. Only what every member that has the
 * named script reaches counts, so one unwired package keeps the gate open.
 */
export function memberScripts(text, members = []) {
  const names = new Set()
  for (const [, flags, target] of text.matchAll(RECURSIVE)) {
    if (!/\s(?:-r|--recursive|--filter|-F)\b/.test(flags)) continue
    const reached = members
      .filter((scripts) => Object.hasOwn(scripts, target))
      .map((scripts) => expandScripts(scripts, [target]).names)
    for (const name of reached[0] ?? []) {
      if (reached.every((other) => other.has(name))) names.add(name)
    }
  }
  return names
}
