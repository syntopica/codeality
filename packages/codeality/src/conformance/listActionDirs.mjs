import { readdir } from 'node:fs/promises'
import { posix, resolve } from 'node:path'

/**
 * Every directory under `.github/actions` that holds an action. Installed
 * packages are not the project's to pin, and a linked directory is not
 * followed: it can lead out of the repository or back into itself.
 */
export async function listActionDirs(root, dir = '.github/actions') {
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- the repository doctor inspects
  const entries = await readdir(resolve(root, dir), {
    withFileTypes: true,
  }).catch(() => [])
  const found = entries.some(({ name }) => /^action\.ya?ml$/.test(name))
    ? [dir]
    : []
  for (const entry of entries) {
    if (entry.isDirectory() && entry.name !== 'node_modules') {
      found.push(...(await listActionDirs(root, posix.join(dir, entry.name))))
    }
  }
  return found
}
