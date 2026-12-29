import { readFile } from 'node:fs/promises'

// The versions recorded by the last run, or null when this project has no
// stamp. A stamp that is there and cannot be read or parsed throws: taken for
// an absent one it would be overwritten.
export async function readVersionStamp(path) {
  let raw
  try {
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    raw = await readFile(path, 'utf8')
  } catch (error) {
    if (error.code === 'ENOENT') return null
    throw error
  }
  const stamp = JSON.parse(raw)
  if (stamp === null || typeof stamp !== 'object' || Array.isArray(stamp)) {
    throw new SyntaxError('not a JSON object')
  }
  return stamp
}
