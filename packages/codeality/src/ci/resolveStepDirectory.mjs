import { posix } from 'node:path'

// Flags that take no value may come before the directory one.
const PNPM_DIR =
  /\bpnpm((?:\s+(?:-s|--silent|--if-present))*)\s+(?:--dir|-C)(?:=|\s+)(\S+)/g

/**
 * Where a `run:` step works inside this repository, and its command without
 * the flag that says so. `pnpm --dir web lint` is `pnpm lint` in `web`, when
 * every pnpm call of the step names the same directory; and `checkout`, the
 * `path` the job checks this repository out to, is its root.
 */
export function resolveStepDirectory({ text, directory, checkout }) {
  const dirs = new Set([...text.matchAll(PNPM_DIR)].map((match) => match[2]))
  const plain = text.replace(PNPM_DIR, 'pnpm$1')
  const calls = (value) => value.match(/\bpnpm\s/g)?.length ?? 0
  const flagged = text.match(PNPM_DIR)?.length ?? 0
  const moved = dirs.size === 1 && calls(text) === flagged
  let resolved = moved
    ? posix.join(directory ?? '.', [...dirs][0])
    : (directory ?? null)
  const root = checkout ? posix.join(checkout, '.') : null
  if (root && resolved !== null) {
    const inside = posix.relative(root, posix.join(resolved, '.'))
    if (!inside.startsWith('..')) resolved = inside || null
  }
  return { text: moved ? plain : text, workingDirectory: resolved }
}
