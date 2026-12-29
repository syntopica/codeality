import { posix } from 'node:path'

import { readProjectFile } from '../config/readProjectFile.mjs'

/** The `action.yml` or `action.yaml` of a directory of the repository, or null. */
export async function readAction(root, dir) {
  if (dir.startsWith('..') || dir.startsWith('.github/workflows/')) return null
  for (const file of ['action.yml', 'action.yaml']) {
    const path = posix.join(dir, file)
    const text = await readProjectFile(root, path).catch(() => null)
    if (text !== null) return { name: dir, path, text }
  }
  return null
}
