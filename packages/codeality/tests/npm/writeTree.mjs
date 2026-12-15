import { mkdir, mkdtemp, realpath, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

// Test fixture: a temporary directory holding `files` (relative path -> text,
// objects written as JSON). Returns its real path.
export async function writeTree(files) {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'cq-tree-')))
  for (const [name, content] of Object.entries(files)) {
    await mkdir(dirname(join(root, name)), { recursive: true })
    await writeFile(
      join(root, name),
      typeof content === 'string' ? content : JSON.stringify(content, null, 2),
    )
  }
  return root
}
