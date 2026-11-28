import { randomUUID } from 'node:crypto'
import { rename, rm, writeFile } from 'node:fs/promises'
import { isReplaceableStamp } from './isReplaceableStamp.mjs'

// Keys other ecosystems' tools keep in the same file are left as they are. A
// stamp that is a symlink or not a regular file is left alone, so a committed
// link cannot redirect the write; the file is replaced by renaming a temporary one.
export async function writeVersionStamp(path, stamp, installed) {
  if (!(await isReplaceableStamp(path))) return
  const next = { ...stamp }
  for (const { name, version } of installed) next[name] = version
  const sorted = Object.fromEntries(
    Object.entries(next).toSorted(([a], [b]) => a.localeCompare(b)),
  )
  const temporary = `${path}.${randomUUID()}.tmp`
  try {
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- A random name beside the stamp; written once, then renamed over it.
    await writeFile(temporary, `${JSON.stringify(sorted, null, 2)}\n`, {
      flag: 'wx',
    })
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- Both paths were built above from the stamp path.
    await rename(temporary, path)
  } catch (error) {
    await rm(temporary, { force: true })
    throw error
  }
}
