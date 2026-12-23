import { readdir, readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'

/**
 * The manifest of every package in pnpm's virtual store of the project, with
 * the ranges its author declared: the lockfile only keeps what they resolved
 * to. A package's own copy is the real directory of its entry; the links beside
 * it are its dependencies. Null when there is no such store (nothing installed,
 * a hoisted linker, a global virtual store).
 */
export async function readInstalledManifests(root) {
  const store = resolve(root, 'node_modules/.pnpm')
  const directories = async (path) => {
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    const entries = await readdir(path, { withFileTypes: true }).catch(() => [])
    return entries
      .filter((entry) => entry.isDirectory())
      .map(({ name }) => join(path, name))
  }
  const read = async (directory) => {
    try {
      const path = join(directory, 'package.json')
      // eslint-disable-next-line security/detect-non-literal-fs-filename
      return [JSON.parse(await readFile(path, 'utf8'))]
    } catch {
      return []
    }
  }
  const manifests = await Promise.all(
    (await directories(store)).map(async (entry) => {
      const own = await Promise.all(
        (await directories(join(entry, 'node_modules'))).map((path) =>
          /[\\/]@[^\\/]+$/.test(path) ? directories(path) : [path],
        ),
      )
      return Promise.all(own.flat().map(read))
    }),
  )
  const found = manifests.flat(2)
  return found.length ? found : null
}
