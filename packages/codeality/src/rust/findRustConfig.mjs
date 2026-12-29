import { resolve } from 'node:path'

import { readProjectFile } from '../config/readProjectFile.mjs'

/**
 * The configuration file a Rust tool started in the project reads: the first
 * of `names` in it or in the nearest parent up to the repository root, as
 * `cargo baseline init` looks it up. `path` is relative to the project.
 */
export async function findRustConfig({ abs, path }, names) {
  const depth = path === '.' ? 0 : path.split('/').length
  for (let up = 0; up <= depth; up += 1) {
    const prefix = '../'.repeat(up)
    for (const name of names) {
      const text = await readProjectFile(resolve(abs, prefix || '.'), name)
      if (text !== null) return { path: `${prefix}${name}`, text }
    }
  }
  return null
}
