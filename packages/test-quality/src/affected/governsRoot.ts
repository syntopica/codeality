import { dirname } from 'node:path'

import { isInside } from '@/affected/isInside.js'

/**
 * Whether a file sits where it can configure the tests under `root`: inside
 * it, or in a directory above it, as a workspace lockfile does. A manifest in
 * a sibling package (`packages/core/package.json` beside `apps/web`) cannot,
 * and the modules it exports are traced through the import graph instead.
 */
export const governsRoot = (path: string, root: string): boolean =>
  isInside(root, path) || isInside(dirname(path), root)
