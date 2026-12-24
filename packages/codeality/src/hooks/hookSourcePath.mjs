import { basename, dirname, join } from 'node:path'

/**
 * The file that says what an installed hook runs. Husky 9 points git at
 * `.husky/_`, where every hook is the same stub that calls the file of that
 * name one directory up; any other hooks directory holds the hook itself.
 */
export function hookSourcePath(hooksDir, hook) {
  const husky = dirname(hooksDir)
  return basename(hooksDir) === '_' && basename(husky) === '.husky'
    ? join(husky, hook)
    : join(hooksDir, hook)
}
