import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

/**
 * Runs a read-only git command for doctor. A repository's own config can
 * name programs git runs as a side effect - core.fsmonitor on any index
 * read - so every call turns that off: doctor must not execute anything a
 * project configures. Resolves to `{ stdout, stderr }`, rejects like
 * execFile.
 */
export function runGit(args, options = {}) {
  return promisify(execFile)('git', ['-c', 'core.fsmonitor=false', ...args], {
    maxBuffer: 64 * 1024 * 1024,
    ...options,
  })
}
