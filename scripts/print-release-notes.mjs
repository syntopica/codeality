#!/usr/bin/env node
// Prints the GitHub Release notes of one npm package at the version in its
// package.json. publish.yml pipes them to `gh release create`.
//
// Usage:
//   node scripts/print-release-notes.mjs <package folder name>

import { readFile } from 'node:fs/promises'
import { argv, exit, stderr, stdout } from 'node:process'

import { releaseNotes } from './releaseNotes.mjs'

const folder = argv[2]
const base = new URL(`../packages/${folder}/`, import.meta.url)
/* eslint-disable security/detect-non-literal-fs-filename -- a package folder of this repository */
const { name, version } = JSON.parse(
  await readFile(new URL('package.json', base), 'utf8'),
)
const notes = releaseNotes(
  await readFile(new URL('CHANGELOG.md', base), 'utf8'),
  version,
)
/* eslint-enable security/detect-non-literal-fs-filename */
if (notes === null) {
  stderr.write(`packages/${folder}/CHANGELOG.md has no '## ${version}' entry\n`)
  exit(1)
}

// The CLI runs without being installed; the rest are development dependencies.
const command = folder === 'codeality' ? 'dlx' : 'add -D'
const usage = folder === 'codeality' ? ' doctor' : ''
const repository = 'https://github.com/syntopica/codeality'
stdout.write(`${notes}

\`\`\`sh
pnpm ${command} ${name}@${version}${usage}
\`\`\`

The [npm package](https://www.npmjs.com/package/${name}/v/${version}) carries a provenance record that links it to the commit it was built from. Older versions are in the [changelog](${repository}/blob/main/packages/${folder}/CHANGELOG.md).
`)
