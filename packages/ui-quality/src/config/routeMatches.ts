import { matchesGlob } from 'node:path'

/**
 * `matchesGlob`, plus the two readings it lacks: a leading `!/` selects what the
 * rest does not, and `/admin/**` also selects `/admin`.
 */
export const routeMatches = (path: string, glob: string): boolean => {
  if (glob.startsWith('!/')) return !routeMatches(path, glob.slice(1))
  if (matchesGlob(path, glob)) return true
  const [pathname = path] = path.split('?')
  return glob.endsWith('/**') && matchesGlob(pathname, glob.slice(0, -3))
}
