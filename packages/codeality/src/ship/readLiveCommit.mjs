import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

/**
 * The commit production runs, as the project's `--live` command prints it:
 * the last commit hash of its output. Null when the command fails, hangs or
 * prints none, which the caller treats as "not known yet".
 */
export async function readLiveCommit(root, command) {
  try {
    const { stdout } = await promisify(execFile)('sh', ['-c', command], {
      cwd: root,
      timeout: 60_000,
    })
    return stdout.match(/\b[0-9a-f]{7,64}\b/g)?.at(-1) ?? null
  } catch {
    return null
  }
}
