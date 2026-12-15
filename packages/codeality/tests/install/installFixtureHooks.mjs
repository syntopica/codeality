import { chmod, mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

// Test helper: what `lefthook install` leaves in a clone - one executable
// dispatcher per hook.
export async function installFixtureHooks(root) {
  await mkdir(join(root, '.git/hooks'), { recursive: true })
  for (const hook of ['pre-commit', 'commit-msg', 'pre-push']) {
    const path = join(root, '.git/hooks', hook)
    await writeFile(path, `#!/bin/sh\nexec lefthook run ${hook} "$@"\n`)
    // writeFile's mode applies only to a file it creates.
    await chmod(path, 0o755)
  }
}
