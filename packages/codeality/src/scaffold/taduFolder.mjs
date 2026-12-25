import { access } from 'node:fs/promises'
import { resolve } from 'node:path'

// Where a format 2 backlog is: `todo` only until `tadu migrate` moves it.
const FOLDERS = ['.tadu', 'todo']

/** The folder of the task files of the repository at `root`, or null. */
export async function taduFolder(root) {
  for (const folder of FOLDERS) {
    try {
      // The folder may link to a backlog kept in another repository.
      await access(resolve(root, folder, 'tadu.json'))
      return folder
    } catch {
      /* not there */
    }
  }
  return null
}
