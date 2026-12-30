import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { stripBom } from '../config/stripBom.mjs'

export async function extendsGeneratedTsConfig(root) {
  let raw
  try {
    // `root` is the directory this CLI was invoked against — reading its
    // tsconfig is the tool's job, not untrusted input.
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    raw = await readFile(resolve(root, 'tsconfig.json'), 'utf8')
  } catch {
    return false
  }
  let parsed
  try {
    parsed = JSON.parse(stripBom(raw))
  } catch {
    // JSONC (comments, trailing commas) is valid tsconfig input but not valid
    // JSON. Treat an unreadable config as authored rather than generated, so
    // an unparseable file never silently drops a requirement.
    return false
  }
  const field = parsed.extends
  const entries = Array.isArray(field) ? field : field == null ? [] : [field]
  // A tsconfig inside a dot-directory is build output its framework regenerates,
  // never a file anyone authored and never one that could extend a shared preset.
  return entries.some((entry) => /(?:^|\/)\.[^/]+\//.test(entry))
}
