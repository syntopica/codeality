import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

// Test helper: runs the real `codeality` bin and returns its streams.
export function runBin(args, options = {}) {
  const bin = fileURLToPath(new URL('../../bin/codeality.mjs', import.meta.url))
  const result = spawnSync(process.execPath, [bin, ...args], {
    encoding: 'utf8',
    ...options,
  })
  return { code: result.status, stdout: result.stdout, stderr: result.stderr }
}
