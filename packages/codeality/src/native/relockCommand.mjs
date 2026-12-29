import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { lockfilesOf } from '../install/lockfilesOf.mjs'

/**
 * The command that brings a project's lock up to date with its manifest,
 * and the files it may rewrite; null for an ecosystem whose `init` changes
 * no dependency.
 */
export async function relockCommand({ ecosystem, abs, path }) {
  if (ecosystem === 'python') {
    return { argv: ['uv', 'lock'], touches: lockfilesOf(path, ['uv.lock']) }
  }
  if (ecosystem !== 'dart') return null
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- the manifest of the project being installed
  const pubspec = await readFile(resolve(abs, 'pubspec.yaml'), 'utf8')
  const tool = /^\s+sdk:\s*flutter\b/m.test(pubspec) ? 'flutter' : 'dart'
  return {
    argv: [tool, 'pub', 'get'],
    touches: lockfilesOf(path, ['pubspec.lock']),
  }
}
