import { access, realpath } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'

/**
 * The real directory of a package as `from` would resolve it, or null when it
 * is not installed.
 *
 * Node's own resolution order, walked by hand: `require.resolve` refuses
 * packages whose `exports` map has no `./package.json` entry, which is most of
 * them, and would report a package that is installed and working as missing.
 */
export async function findInstalledPackage(from, name) {
  let dir = from
  for (;;) {
    const candidate = resolve(dir, 'node_modules', name)
    try {
      await access(resolve(candidate, 'package.json'))
      // Resolved through the symlink, not to it. Under pnpm's isolated layout
      // every installed package is a link into `.pnpm/<hash>/node_modules/`,
      // and its own dependencies are siblings *there*. Climbing from the link
      // path instead walks back out to the workspace root and finds none of
      // them.
      // eslint-disable-next-line security/detect-non-literal-fs-filename
      return await realpath(candidate)
    } catch {
      /* keep climbing */
    }
    const parent = dirname(dir)
    if (parent === dir) return null
    dir = parent
  }
}
