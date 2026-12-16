import { dirname, join, normalize, relative } from 'node:path'

import { parse } from 'yaml'

import { readProjectFile } from '../config/readProjectFile.mjs'

/**
 * A project's analysis_options.yaml and every local file it includes, the
 * nearest first, as `{ path, text, options }` with `path` relative to the
 * project. Includes of a package are left as names.
 */
export async function analysisOptions(repoRoot, project) {
  const files = []
  const seen = new Set()
  const pending = [join(project, 'analysis_options.yaml')]
  while (pending.length) {
    const path = normalize(pending.shift())
    if (seen.has(path)) continue
    seen.add(path)
    const text = await readProjectFile(repoRoot, path)
    if (text === null) continue
    const options = parse(text) ?? {}
    files.push({ path: relative(project, path), text, options })
    for (const include of [options.include ?? []].flat()) {
      if (!include.startsWith('package:')) {
        pending.push(join(dirname(path), include))
      }
    }
  }
  return files
}
