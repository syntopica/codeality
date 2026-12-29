import { readdir } from 'node:fs/promises'
import { posix, resolve } from 'node:path'

import { segmentPattern } from './segmentPattern.mjs'

// Build output and installed packages hold no member, and are large.
const SKIPPED = new Set(['.git', 'node_modules', 'target'])

/**
 * The directories under `base` (relative to `root`) that the segments of a
 * member glob match; `**` stands for any number of directories, none included.
 */
export async function expandMemberGlob(root, segments, base = '.') {
  if (segments.length === 0) return [base]
  const [segment, ...rest] = segments
  if (!/[*?[]/.test(segment)) {
    return expandMemberGlob(root, rest, posix.join(base, segment))
  }
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- a directory the project's own Cargo.toml names
  const entries = await readdir(resolve(root, base), {
    withFileTypes: true,
  }).catch(() => [])
  const deep = segment === '**'
  const pattern = deep ? null : segmentPattern(segment)
  const found = deep ? await expandMemberGlob(root, rest, base) : []
  for (const entry of entries) {
    if (!entry.isDirectory()) continue
    if (deep ? SKIPPED.has(entry.name) : !pattern.test(entry.name)) continue
    const path = posix.join(base, entry.name)
    found.push(...(await expandMemberGlob(root, deep ? segments : rest, path)))
  }
  return found
}
