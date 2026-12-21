#!/usr/bin/env node
import process from 'node:process'

import { explainCheck } from '../src/cli/explainCheck.mjs'
import { runDoctor } from '../src/cli/runDoctor.mjs'
import { runInstall } from '../src/cli/runInstall.mjs'
import { runShip } from '../src/cli/runShip.mjs'

// exitCode rather than exit(): on macOS a pipe is written asynchronously, and
// exiting at once truncates a long --json stream.
const [command, ...rest] = process.argv.slice(2)
if (command === 'doctor') {
  process.exitCode = await runDoctor(rest)
} else if (command === 'install') {
  process.exitCode = await runInstall(rest)
} else if (command === 'ship') {
  process.exitCode = await runShip(rest)
} else if (command === 'explain' && rest.length === 1) {
  const text = explainCheck(rest[0])
  if (text) process.stdout.write(text)
  else process.stderr.write(`codeality: unknown check ${rest[0]}\n`)
  process.exitCode = text ? 0 : 2
} else {
  process.stderr.write(
    'usage: codeality doctor [path] [--workspace [root]] [--json] [--offline] [--strict] [--only <ecosystem|check-id>]\n       codeality install [path...] [--workspace [root]] [--write] [--json] [--offline] [--allow-dirty] [--only <ecosystem|check-id>] [--profile <template>]\n       codeality explain <check-id>\n       codeality ship [--live <command>]\n',
  )
  process.exitCode = 2
}
