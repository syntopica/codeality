import type { ObsoleteSnapshots } from '@/model/ObsoleteSnapshots.js'

/**
 * Reads the `Snapshots  N obsolete` block of vitest's summary: the count and
 * the `file` and `snapshot name` lines under it. Null when none is obsolete.
 */
export const parseObsoleteSnapshots = (
  stdout: string,
): ObsoleteSnapshots | null => {
  const lines = stdout.split('\n')
  const start = lines.findIndex((line) =>
    /^\s*Snapshots\s.*\bobsolete\b/.test(line),
  )
  if (start === -1) return null
  const count = Number(/(\d+) obsolete/.exec(lines[start] ?? '')?.[1] ?? 0)
  const detail: string[] = []
  for (const line of lines.slice(start + 1)) {
    if (!/^\s+[↳·]/.test(line)) break
    detail.push(line.replace(/^\s+/, '').replace(/^↳\s*/, ''))
  }
  return { count, lines: detail }
}
