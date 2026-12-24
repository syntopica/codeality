import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

import { changelogVersions } from './changelogVersions.mjs'
import { readManifestTable } from './readManifestTable.mjs'
import { tagProblem } from './tagProblem.mjs'

test('a CHANGELOG version is read in both heading forms', () => {
  const text =
    '# Log\n\n## [Unreleased]\n\n## [0.4.4] - 2026-12-17\n\n## 0.4.3\n'
  assert.deepEqual(
    [...changelogVersions(text)],
    ['Unreleased', '0.4.4', '0.4.3'],
  )
})

test('the version comes from its own table, not from a dependency', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'release-check-'))
  t.after(() => rm(dir, { recursive: true }))
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- this test's own temporary folder
  await writeFile(
    join(dir, 'Cargo.toml'),
    '[package]\nname = "tool"\nversion = "1.2.3"\n\n[dependencies.x]\nversion = "9.0.0"\n',
  )
  const found = { dir, name: 'tool', version: '1.2.3' }
  assert.deepEqual(await readManifestTable(dir, 'Cargo.toml', 'package'), found)
  assert.equal(await readManifestTable(dir, 'Cargo.toml', 'workspace'), null)
  assert.equal(await readManifestTable(dir, 'pyproject.toml', 'project'), null)
})

test('a tag that exists only in this clone is a problem', () => {
  const local = new Set(['a-v1'])
  assert.equal(tagProblem('a-v1', { local, remote: null }), null)
  assert.equal(tagProblem('a-v1', { local, remote: new Set(['a-v1']) }), null)
  assert.match(
    tagProblem('a-v1', { local, remote: new Set() }),
    /not on origin/,
  )
  assert.match(tagProblem('b-v1', { local, remote: new Set() }), /no git tag/)
  // Cut on another machine and not fetched here yet: released all the same.
  assert.equal(tagProblem('b-v1', { local, remote: new Set(['b-v1']) }), null)
})
