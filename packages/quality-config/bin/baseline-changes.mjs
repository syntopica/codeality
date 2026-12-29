#!/usr/bin/env node
// Prints what changed in the baseline packages since the last time this
// command ran in the project, and what the person upgrading must do about it.
//
// Usage:
//   baseline-changes [dir] [--no-write]
//
// Installed copies carry no release notes of their own, and pnpm 10+ does not
// run dependency lifecycle scripts, so no package can announce its own upgrade.
// This runs from the project's own gate (`check:ci`) instead. It compares the
// installed versions with the ones recorded in `.baseline-versions.json`
// (commit that file), prints the CHANGELOG.md sections in between - every
// `### Action required` subsection first - then records the installed versions,
// so the notice appears once, in the run that follows the upgrade.
//
// Exit code is always 0: a notice is not a gate. Under `CI` the file is never
// written, so a pipeline cannot swallow a notice a person has not seen.
import { join, resolve } from 'node:path'
import { argv, cwd, env, exit } from 'node:process'
import { findChanges } from './findChanges.mjs'
import { formatChanges } from './formatChanges.mjs'
import { readInstalledPackages } from './readInstalledPackages.mjs'
import { readVersionStamp } from './readVersionStamp.mjs'
import { writeVersionStamp } from './writeVersionStamp.mjs'

const STAMP_FILE = '.baseline-versions.json'
const args = argv.slice(2)
const root = resolve(cwd(), args.find((arg) => !arg.startsWith('--')) ?? '.')
const mayWrite = !args.includes('--no-write') && !env.CI

const installed = await readInstalledPackages(root)
const stampPath = join(root, STAMP_FILE)
let stamp
try {
  stamp = await readVersionStamp(stampPath)
} catch (error) {
  console.warn(
    `baseline-changes: cannot read ${STAMP_FILE} (${error instanceof SyntaxError ? 'not a JSON object' : error.code}), left as it is. Repair it, or delete it to record the installed versions again.`,
  )
  exit(0)
}
const changes = stamp ? findChanges(installed, stamp) : []

if (changes.length > 0) {
  console.log(
    `baseline-changes: ${changes.length} package(s) upgraded since ${STAMP_FILE} was written.\n`,
  )
  console.log(formatChanges(changes))
} else if (!stamp) {
  console.log(
    `baseline-changes: no ${STAMP_FILE} yet, recording the installed versions.`,
  )
}

if (mayWrite && installed.length > 0) {
  await writeVersionStamp(stampPath, stamp ?? {}, installed)
}
