import { readFile } from 'node:fs/promises'

// The versions recorded by the last run, or null when this project has none.
export async function readVersionStamp(path) {
  try {
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    return JSON.parse(await readFile(path, 'utf8'))
  } catch {
    return null
  }
}
