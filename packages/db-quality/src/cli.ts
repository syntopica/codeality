import process, { argv, cwd, stderr, stdout } from 'node:process'

import { runCli } from '@/cli/runCli.js'
import { spawnRunner } from '@/tools/spawnRunner.js'

// exitCode rather than exit(): on macOS a pipe is written asynchronously, and
// exiting drops whatever is past its first 64 KB.
process.exitCode = runCli(argv.slice(2), {
  root: cwd(),
  runner: spawnRunner,
  stdout: (text) => {
    stdout.write(text)
  },
  stderr: (text) => {
    stderr.write(text)
  },
})
