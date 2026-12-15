import { runInstall } from '../../src/cli/runInstall.mjs'

// Test helper: runs `codeality install` in this process with a fake command
// runner, capturing its streams and every command it was asked to run.
export async function runInstallInProcess(args, { run, fetch } = {}) {
  let stdout = ''
  let stderr = ''
  const ran = []
  const code = await runInstall(args, {
    stdout: { write: (text) => (stdout += text) },
    stderr: { write: (text) => (stderr += text) },
    cwd: process.cwd(),
    fetch,
    run: async (argv, options) => {
      ran.push([argv.join(' '), options.cwd])
      return run ? run(argv, options) : { code: 0, output: '' }
    },
  })
  return { code, stdout, stderr, ran }
}
