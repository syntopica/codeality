import { runDoctor } from '../../src/cli/runDoctor.mjs'

// Test helper: runs `codeality doctor` in this process, capturing its
// streams, so the command's own code is measured by coverage.
export async function runInProcess(args, { home } = {}) {
  let stdout = ''
  let stderr = ''
  const code = await runDoctor(args, {
    stdout: { write: (text) => (stdout += text) },
    stderr: { write: (text) => (stderr += text) },
    cwd: process.cwd(),
    home,
  })
  return { code, stdout, stderr }
}
