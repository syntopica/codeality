#!/usr/bin/env node
// Used by .github/workflows/publish-dart.yml: tells whether the version a
// `<package>-v<version>` tag names is already on pub.dev, so a tag pushed for
// a release that was published by hand (every package's first one) skips the
// publish instead of failing on the duplicate. Writes `published=true|false`
// to $GITHUB_OUTPUT.
//
// Usage:
//   TAG=codeality_dart-v0.1.0 node scripts/pub-version-published.mjs

import { appendFile } from 'node:fs/promises'
import { env } from 'node:process'

import { pubVersionState } from './pubVersionState.mjs'

const match = /^(?<name>[a-z0-9_]+)-v(?<version>\d+\.\d+\.\d+)$/.exec(
  env.TAG ?? '',
)
if (!match) throw new Error(`not a <package>-v<version> tag: ${env.TAG}`)
const { name, version } = match.groups

const response = await fetch(
  `https://pub.dev/api/packages/${name}/versions/${version}`,
)
const published = pubVersionState(response.status) === 'published'
console.log(
  `${name} ${version} is ${published ? 'already' : 'not yet'} on pub.dev`,
)
if (env.GITHUB_OUTPUT)
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- the runner's own output file
  await appendFile(env.GITHUB_OUTPUT, `published=${published}\n`)
