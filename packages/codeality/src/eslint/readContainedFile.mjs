import { readFile, realpath, stat } from 'node:fs/promises'
import { isAbsolute, join, relative } from 'node:path'

/**
 * The text of `path` (relative to `root`) when it resolves - symlinks
 * included - to a regular file inside `root` no larger than `maxBytes`;
 * otherwise throws. Config files name other files, and a hostile one must
 * not make doctor read outside the project or an endless device.
 */
export async function readContainedFile(root, path, maxBytes = 1024 * 1024) {
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- the project root doctor inspects
  const realRoot = await realpath(root)
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- checked against realRoot below before any read
  const target = await realpath(join(root, path))
  const inside = relative(realRoot, target)
  if (!inside || inside.startsWith('..') || isAbsolute(inside)) {
    throw new Error(`${path} is outside the project`)
  }
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- contained path
  const info = await stat(target)
  if (!info.isFile() || info.size > maxBytes) {
    throw new Error(`${path} is not a regular file under ${maxBytes} bytes`)
  }
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- contained path
  return readFile(target, 'utf8')
}
