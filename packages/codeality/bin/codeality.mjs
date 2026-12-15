#!/usr/bin/env node
import process from 'node:process'

import { runDoctor } from '../src/cli/runDoctor.mjs'

// exitCode rather than exit(): on macOS a pipe is written asynchronously, and
// exiting at once truncates a long --json stream.
const [command, ...rest] = process.argv.slice(2)
if (command === 'doctor') {
  process.exitCode = await runDoctor(rest)
} else {
  process.stderr.write(
    'usage: codeality doctor [path] [--workspace [root]] [--json] [--offline] [--strict] [--only <ecosystem|check-id>]\n',
  )
  process.exitCode = 2
}
