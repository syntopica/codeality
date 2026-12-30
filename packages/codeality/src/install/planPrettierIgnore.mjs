import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { taduFolder } from '../scaffold/taduFolder.mjs'

/**
 * What the `format:check` script install adds must not read: the lockfile,
 * written by pnpm in its own style, the build and coverage output, and the
 * task files tadu writes. An ignore file of the project keeps its lines and
 * gets the lockfile when it lacks it.
 */
export async function planPrettierIgnore(root, base) {
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- a fixed name at the repository root
  const current = await readFile(
    resolve(root, '.prettierignore'),
    'utf8',
  ).catch(() => null)
  if (current?.includes('pnpm-lock.yaml')) return []
  const tadu = await taduFolder(root)
  const lines = [
    'dist/',
    'coverage/',
    'pnpm-lock.yaml',
    ...(tadu ? [`${tadu}/`] : []),
  ]
  return [
    {
      ...base,
      kind: 'file',
      path: '.prettierignore',
      edit:
        current === null
          ? { type: 'create', content: `${lines.join('\n')}\n` }
          : { type: 'append', content: 'pnpm-lock.yaml\n' },
    },
  ]
}
