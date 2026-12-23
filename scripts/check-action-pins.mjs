#!/usr/bin/env node
// Compares every GitHub action this repository pins, in its own workflows, the
// templates and the files that render a workflow, with the action's latest
// release. A pin that falls behind reaches each repository `install` writes.
//
// Needs the network, so it runs in `release:check` and not in `check:ci`.
// Dependabot reads `.github/workflows` only: it never sees the rendered pins.
//
// Usage:
//   node scripts/check-action-pins.mjs

import { execFile } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { exit } from 'node:process'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

import { readActionTags } from '../packages/codeality/src/versions/readActionTags.mjs'
import { listStalePins } from './listStalePins.mjs'
import { releaseAgeDays } from './releaseAgeDays.mjs'

// A malicious release is usually found within days, so a new one waits.
const MINIMUM_AGE_DAYS = 7
// Publishes a moving branch per toolchain and no release to compare with.
const WITHOUT_RELEASES = ['dtolnay/rust-toolchain']

const exec = promisify(execFile)
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const { stdout } = await exec(
  'git',
  ['grep', '-lE', '@[0-9a-f]{40}', '--', ':!todo', ':!docs', ':!*/tests/*'],
  { cwd: root },
)
const files = await Promise.all(
  stdout
    .trim()
    .split('\n')
    .map(async (path) => ({
      path,
      // The paths come from git, inside this repository.
      // eslint-disable-next-line security/detect-non-literal-fs-filename
      text: await readFile(resolve(root, path), 'utf8'),
    })),
)
const stale = await listStalePins(files, {
  skip: WITHOUT_RELEASES,
  tags: (name) => readActionTags(name, { exec, timeoutMs: 30_000 }),
})
let behind = 0
for (const { name, version, commit, paths, moved } of stale) {
  if (moved.length) {
    behind += 1
    console.error(
      `${name}: the tag noted beside a pin is now at another commit, or gone. Do not update before finding out why:\n  ${moved.join('\n  ')}`,
    )
    continue
  }
  const age = await releaseAgeDays(name, version)
  if (age === null) {
    behind += 1
    console.error(
      `${name} ${version} has no GitHub release, so its age is unknown. Review it by hand:\n  ${paths.join('\n  ')}`,
    )
    continue
  }
  if (age < MINIMUM_AGE_DAYS) {
    console.log(`${name} ${version} is ${age.toFixed(1)} days old: not yet`)
    continue
  }
  behind += 1
  console.error(
    `${name} is behind ${version} (${commit}). GitHub dates the release, not the commit its tag points at now: read the changes before pinning it. In:\n  ${paths.join('\n  ')}`,
  )
}
if (behind) exit(1)
console.log(
  `check-action-pins: every pinned action is at its latest settled release (not checked: ${WITHOUT_RELEASES.join(', ')})`,
)
