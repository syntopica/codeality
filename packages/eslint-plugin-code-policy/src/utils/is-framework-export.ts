import { isInFolder } from '@/utils/is-in-folder.js'
import { isNextRouterFilename } from '@/utils/is-next-router-filename.js'
import { NEXT_RESERVED_EXPORTS } from '@/utils/next-reserved-exports.js'
import { PAGES_RESERVED_EXPORTS } from '@/utils/pages-reserved-exports.js'
import { ROUTE_METHODS } from '@/utils/route-methods.js'

/**
 * Whether the framework reads this export from this very file, so it cannot
 * move to another one and is not an extra unit.
 */
export function isFrameworkExport(
  name: string,
  filename: string,
  cwd: string,
): boolean {
  if (isNextRouterFilename(filename)) {
    if (NEXT_RESERVED_EXPORTS.has(name) || ROUTE_METHODS.has(name)) return true
  }
  return (
    (PAGES_RESERVED_EXPORTS.has(name) || ROUTE_METHODS.has(name)) &&
    isInFolder(filename, cwd, 'pages')
  )
}
