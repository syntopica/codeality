import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

// The oxlint pre-filter config, read from @syntopica/quality-config rather
// than restated here. oxlint takes a JSON file, not a factory, so the only way
// to keep one source of truth is to copy the shipped file at scaffold time -
// and to read it from the package, so a change there reaches new projects
// without this file being touched.
//
// Resolved from the project first, so the copy matches the version it has.
// A project being adopted has no quality-config yet; it gets the copy this
// package ships in catalog/references.
export function oxlintConfig(root) {
  let path
  try {
    path = createRequire(join(root, 'package.json')).resolve(
      '@syntopica/quality-config/oxlint',
    )
  } catch {
    path = fileURLToPath(
      new URL('../../catalog/references/oxlintrc.json', import.meta.url),
    )
  }
  // Module resolution of a fixed specifier, or a file this package ships.
  // eslint-disable-next-line security/detect-non-literal-fs-filename
  return readFileSync(path, 'utf8')
}
