#!/usr/bin/env node
// Fails (exit 1) when a released `### Action required` section in any
// packages/*/CHANGELOG.md has no migration record with that package and
// version in its packages/*/migrations.json. Run by `pnpm release:check`.
//
//   node scripts/check-migrations.mjs
import { readdir, readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { exit } from 'node:process'
import { fileURLToPath } from 'node:url'

import { findUnrecordedActions } from '../packages/codeality/src/migrations/findUnrecordedActions.mjs'

const PACKAGES_DIR = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../packages',
)

async function readOptional(path) {
  try {
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- files under packages/
    return await readFile(path, 'utf8')
  } catch (error) {
    if (error.code === 'ENOENT') return null
    throw error
  }
}

const changelogs = []
const records = []
for (const entry of await readdir(PACKAGES_DIR, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue
  const dir = resolve(PACKAGES_DIR, entry.name)
  const changelog = await readOptional(resolve(dir, 'CHANGELOG.md'))
  if (changelog === null) continue
  const manifest =
    (await readOptional(resolve(dir, 'package.json'))) ??
    (await readOptional(resolve(dir, 'pyproject.toml'))) ??
    (await readOptional(resolve(dir, 'pubspec.yaml'))) ??
    (await readOptional(resolve(dir, 'Cargo.toml'))) ??
    ''
  const name =
    /"name":\s*"([^"]+)"/.exec(manifest)?.[1] ??
    /^name\s*[:=]\s*"?([\w@/.-]+)"?/m.exec(manifest)?.[1] ??
    entry.name
  changelogs.push({ package: name, changelog })
  records.push(
    ...JSON.parse(
      (await readOptional(resolve(dir, 'migrations.json'))) ?? '[]',
    ),
  )
}

const gaps = findUnrecordedActions(changelogs, records)
for (const gap of gaps) {
  console.error(
    `check-migrations: ${gap.package} ${gap.version} has "### Action required" but no record in its migrations.json`,
  )
}
if (gaps.length) exit(1)
console.log(
  'check-migrations: every Action required release has a migration record.',
)
