import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const BIN = join(import.meta.dirname, '../bin/baseline-changes.mjs')

export const CHANGELOG = `# Changelog

## [Unreleased]

- not shipped yet

## 0.2.0

### Action required

- Rename \`old.json\` to \`new.json\`.

### Changed

- Faster gate.

## 0.1.5

- Patch note.

## 0.1.0

- First release.
`

// A project with one installed package and, optionally, a recorded stamp.
export function createUpgradeFixture(options: {
  installed: string
  stamp?: Record<string, string>
  changelog?: string | null
}) {
  const root = mkdtempSync(join(tmpdir(), 'baseline-changes-'))
  const directory = join(root, 'node_modules/@syntopica/demo')
  mkdirSync(directory, { recursive: true })
  writeFileSync(
    join(directory, 'package.json'),
    JSON.stringify({ name: '@syntopica/demo', version: options.installed }),
  )
  if (options.changelog !== null) {
    writeFileSync(
      join(directory, 'CHANGELOG.md'),
      options.changelog ?? CHANGELOG,
    )
  }
  if (options.stamp) {
    writeFileSync(
      join(root, '.baseline-versions.json'),
      JSON.stringify(options.stamp),
    )
  }
  return {
    root,
    run(args: string[] = [], env: Record<string, string> = {}) {
      const result = spawnSync('node', [BIN, root, ...args], {
        encoding: 'utf8',
        env: { ...process.env, CI: '', ...env },
      })
      return {
        status: result.status,
        stdout: result.stdout,
        stderr: result.stderr,
      }
    },
    stamp: () =>
      JSON.parse(
        readFileSync(join(root, '.baseline-versions.json'), 'utf8'),
      ) as Record<string, string>,
  }
}
