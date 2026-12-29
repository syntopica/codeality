import { readdir } from 'node:fs/promises'
import { posix, resolve, sep } from 'node:path'

const ACTIONS = '.github/actions'

/** Every directory under `.github/actions` that holds an action. */
export async function listActionDirs(root) {
  let files
  try {
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- the repository doctor inspects
    files = await readdir(resolve(root, ACTIONS), { recursive: true })
  } catch {
    return []
  }
  return files
    .map((file) => file.split(sep).join('/'))
    .filter((file) => /(?:^|\/)action\.ya?ml$/.test(file))
    .map((file) => posix.join(ACTIONS, posix.dirname(file)))
}
