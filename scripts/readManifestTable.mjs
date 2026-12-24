import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

/**
 * `{ dir, name, version }` from one table of a TOML manifest (`[project]` of
 * pyproject.toml, `[package]` of Cargo.toml), or null when the folder has no
 * such file or the table does not state both.
 */
export async function readManifestTable(dir, file, table) {
  let text
  try {
    // `dir` comes from a directory listing of this repo's own packages/.
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    text = await readFile(resolve(dir, file), 'utf8')
  } catch {
    return null
  }
  const lines = text.split('\n')
  const start = lines.indexOf(`[${table}]`)
  if (start === -1) return null
  const rest = lines.slice(start + 1)
  const end = rest.findIndex((line) => line.startsWith('['))
  const body = (end === -1 ? rest : rest.slice(0, end)).join('\n')
  const name = /^name\s*=\s*"([^"]+)"/m.exec(body)?.[1]
  const version = /^version\s*=\s*"([^"]+)"/m.exec(body)?.[1]
  return name && version ? { dir, name, version } : null
}
