import { createHash } from 'node:crypto'
import { readdir, readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'

// Test helper: one hash over every file of a tree outside `.git`, with each
// file's path and mode, so "nothing changed" is checked byte for byte.
export async function treeHash(root) {
  const hash = createHash('sha256')
  const entries = await readdir(root, { recursive: true })
  for (const entry of entries.sort()) {
    if (entry === '.git' || entry.startsWith('.git/')) continue
    const info = await stat(join(root, entry))
    if (!info.isFile()) continue
    hash.update(`${entry}\0${info.mode}\0`)
    hash.update(await readFile(join(root, entry)))
  }
  return hash.digest('hex')
}
