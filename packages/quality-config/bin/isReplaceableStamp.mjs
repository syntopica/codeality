import { lstat } from 'node:fs/promises'

// True when the stamp is absent or a regular file; a symlink or any other
// file kind is never written through.
export async function isReplaceableStamp(path) {
  try {
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- The stamp path is the project's own file; lstat does not follow a symlink.
    return (await lstat(path)).isFile()
  } catch {
    return true
  }
}
