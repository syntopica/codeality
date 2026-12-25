import { access } from 'node:fs/promises'
import { resolve } from 'node:path'

import { taduFolder } from './taduFolder.mjs'

/** Whether the repository at `root` keeps a tadu backlog in git. */
export async function hasTaduBacklog(root) {
  if ((await taduFolder(root)) !== null) return true
  try {
    // A format 1 backlog.
    await access(resolve(root, 'TODO.md'))
    return true
  } catch {
    return false
  }
}
