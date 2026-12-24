import { readdir } from 'node:fs/promises'
import { join } from 'node:path'

import { workspaceSegment } from './workspaceSegment.mjs'

const SKIPPED = new Set(['node_modules', 'bower_components'])

/**
 * The directories under `root` one workspace pattern can select. Every part
 * without a wildcard is followed as written, so a member that does not exist
 * is still returned.
 */
export async function expandWorkspacePattern(root, pattern) {
  const subdirectories = async (directory) => {
    try {
      // eslint-disable-next-line security/detect-non-literal-fs-filename -- a path under the project this CLI was invoked against
      const entries = await readdir(directory, { withFileTypes: true })
      return entries
        .filter((entry) => entry.isDirectory() && !SKIPPED.has(entry.name))
        .map((entry) => entry.name)
    } catch {
      return []
    }
  }
  const expand = async (directory, segments) => {
    if (!segments.length) return [directory]
    const [segment, ...rest] = segments
    if (!/[*?{]/.test(segment)) return expand(join(directory, segment), rest)
    const deep = segment === '**'
    const matches = workspaceSegment(deep ? '*' : segment)
    const found = deep ? await expand(directory, rest) : []
    for (const name of await subdirectories(directory)) {
      if (!matches(name)) continue
      found.push(
        ...(await expand(join(directory, name), deep ? segments : rest)),
      )
    }
    return found
  }
  return expand(root, pattern.split('/'))
}
