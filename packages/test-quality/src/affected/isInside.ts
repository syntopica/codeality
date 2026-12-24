import { relative } from 'node:path'

/** Whether a path is `root` or below it. */
export const isInside = (root: string, path: string): boolean =>
  !relative(root, path).startsWith('..')
