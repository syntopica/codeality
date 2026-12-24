import { createHash } from 'node:crypto'

import { MAX_ROUTE_NAME_LENGTH } from '@/capture/MAX_ROUTE_NAME_LENGTH.js'
import { routeOfFileName } from '@/capture/routeOfFileName.js'

/**
 * A route as part of a file name: `/admin/inbox` is `admin_inbox`. A route the
 * short name does not stand for (`/a?b`, `/a_b`, a path in another script) gets
 * its hash too, so two routes never share a file; so does one with capitals,
 * for a file system that ignores case.
 */
export const routeFileName = (route: string): string => {
  const name =
    route.replaceAll(/[^\w-]+/g, '_').replaceAll(/^_+|_+$/g, '') || 'root'
  if (
    route === routeOfFileName(name) &&
    route === route.toLowerCase() &&
    name.length <= MAX_ROUTE_NAME_LENGTH
  )
    return name
  const hash = createHash('sha256').update(route).digest('hex').slice(0, 16)
  return `${name.slice(0, MAX_ROUTE_NAME_LENGTH)}.${hash}`
}
