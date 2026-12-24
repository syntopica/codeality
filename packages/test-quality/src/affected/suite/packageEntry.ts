import { exportTarget } from '@/affected/suite/exportTarget.js'
import { manifestExports } from '@/tools/manifestExports.js'
import { matchesExportPattern } from '@/tools/matchesExportPattern.js'

/** The path inside a package that `subpath` (`.` or `./x`) loads, by its manifest. */
export const packageEntry = (
  manifest: Record<string, unknown>,
  subpath: string,
): string | undefined => {
  const { exports, main = 'index' } = manifest
  if (exports === undefined) return subpath === '.' ? String(main) : subpath
  const entries = manifestExports(manifest) ?? { '.': exports }
  const key = Object.hasOwn(entries, subpath)
    ? subpath
    : Object.keys(entries).find((name) => matchesExportPattern(subpath, name))
  if (key === undefined) return undefined
  const [prefix = '', suffix = ''] = key.split('*')
  const middle = subpath.slice(prefix.length, subpath.length - suffix.length)
  return exportTarget(entries[key])?.replaceAll('*', middle)
}
