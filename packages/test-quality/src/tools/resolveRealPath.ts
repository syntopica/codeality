import { existsSync, realpathSync } from 'node:fs'

/** A path with its symlinks resolved; a missing path is returned as given. */
export const resolveRealPath = (path: string): string =>
  existsSync(path) ? realpathSync(path) : path
