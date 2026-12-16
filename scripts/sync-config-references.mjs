#!/usr/bin/env node
// `codeality doctor` compares a project's tool configs with the ones the
// baseline ships, and a published package cannot read its sibling packages.
// This copies each shipped config into packages/codeality/catalog/references/,
// so a rule added to a native tool reaches doctor with no second list.
//
// Usage:
//   node scripts/sync-config-references.mjs          write the copies
//   node scripts/sync-config-references.mjs --check  fail (exit 1) if any is stale; used in CI

import { readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { syncFiles } from './syncFiles.mjs'

const PACKAGES = resolve(dirname(fileURLToPath(import.meta.url)), '../packages')
const SOURCES = {
  'ruff.toml': 'codeality-py/src/codeality_py/assets/ruff.toml',
  'golangci.yml': 'codeality-go/internal/scaffold/assets/golangci.yml',
  'clippy.toml': 'cargo-baseline/assets/clippy.toml',
  'workspace-lints.toml': 'cargo-baseline/assets/workspace-lints.toml',
  'swiftlint.yml': '../templates/swift-package/.swiftlint.yml',
  'jscpd.json': 'quality-config/jscpd.json',
  'oxlintrc.json': 'quality-config/oxlintrc.json',
  'tsconfig-base.json': 'tsconfig/base.json',
}

const wanted = new Map()
for (const [name, source] of Object.entries(SOURCES)) {
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- one of the fixed sources above
  wanted.set(name, await readFile(resolve(PACKAGES, source), 'utf8'))
}
await syncFiles({
  name: 'sync-config-references',
  to: resolve(PACKAGES, 'codeality/catalog/references'),
  wanted,
})
