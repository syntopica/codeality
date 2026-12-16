import { isAbsolute, relative, resolve, sep } from 'node:path'

const DISPOSITIONS = new Set(['create', 'merge', 'conflict', 'unchanged'])

/**
 * The plan an `init --check --json` printed, with each path relative to the
 * repository. Other lines (a package manager's progress) are skipped. Null
 * when there is no plan in the output. A path outside the repository throws.
 */
export function parseNativePlan(output, { abs, repoRoot }) {
  const entries = []
  for (const line of output.split('\n')) {
    if (!line.startsWith('{')) continue
    let entry
    try {
      entry = JSON.parse(line)
    } catch {
      continue
    }
    if (typeof entry.path !== 'string') continue
    if (!DISPOSITIONS.has(entry.disposition)) continue
    const path = relative(repoRoot, resolve(abs, entry.path))
    if (path.split(sep)[0] === '..' || isAbsolute(path)) {
      throw new Error(`init planned ${entry.path}, outside the repository`)
    }
    entries.push({ ...entry, path: path.split(sep).join('/') })
  }
  return entries.length ? entries : null
}
