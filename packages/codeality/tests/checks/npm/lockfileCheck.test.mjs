import { mkdtemp, realpath } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { lockfileCheck } from '../../../src/checks/npm/lockfileCheck.mjs'
import { detectPackageManager } from '../../../src/npm/detectPackageManager.mjs'
import { gitRepo } from '../../gitRepo.mjs'
import { writeTree } from '../../npm/writeTree.mjs'

const LOCK = `lockfileVersion: '9.0'

importers:

  .:
    devDependencies:
      knip:
        specifier: ^6.0.0
        version: 6.56.0

  apps/web:
    dependencies:
      react:
        specifier: ^19.0.0
        version: 19.2.0
`
const manifest = (extra = {}) =>
  JSON.stringify({
    packageManager: 'pnpm@12.28.0',
    devDependencies: { knip: '^6.0.0' },
    ...extra,
  })
const repo = async (files) =>
  gitRepo(
    join(await realpath(await mkdtemp(join(tmpdir(), 'cq-lock-'))), 'r'),
    files,
  )
const ctx = (root) => ({
  repo: { root },
  project: { path: '.', abs: root, ecosystem: 'npm', adopted: true },
})
const brief = (findings) =>
  findings.map((f) => [f.subject, f.level, f.status ?? 'open'])

describe('npm:lockfile', () => {
  it('a clean pnpm workspace has no finding', async () => {
    const root = await repo({
      'package.json': manifest(),
      'pnpm-workspace.yaml': "packages:\n  - 'apps/*'\n",
      'apps/web/package.json': JSON.stringify({
        dependencies: { react: '^19.0.0' },
      }),
      'pnpm-lock.yaml': LOCK,
    })
    expect(await lockfileCheck.inspect(ctx(root))).toEqual([])
  })

  it('no lock at all is missing', async () => {
    const root = await repo({ 'package.json': manifest() })
    expect(brief(await lockfileCheck.inspect(ctx(root)))).toEqual([
      ['missing', 'error', 'open'],
    ])
  })

  it('a lock git does not track is untracked', async () => {
    const root = await repo({ 'package.json': manifest() })
    const { writeFile } = await import('node:fs/promises')
    await writeFile(
      join(root, 'pnpm-lock.yaml'),
      LOCK.replace(/\n {2}apps\/web:[\s\S]*$/, '\n'),
    )
    expect(brief(await lockfileCheck.inspect(ctx(root)))).toEqual([
      ['untracked', 'error', 'open'],
    ])
  })

  it('packageManager pnpm beside a package-lock.json is a manager mismatch', async () => {
    const root = await repo({
      'package.json': manifest(),
      'pnpm-lock.yaml': LOCK.replace(/\n {2}apps\/web:[\s\S]*$/, '\n'),
      'package-lock.json': '{}',
    })
    expect(brief(await lockfileCheck.inspect(ctx(root)))).toEqual([
      ['manager-mismatch', 'error', 'open'],
    ])
  })

  it('lockfiles of two managers and no packageManager are ambiguous', async () => {
    const root = await repo({
      'package.json': JSON.stringify({ devDependencies: { knip: '^6.0.0' } }),
      'pnpm-lock.yaml': LOCK.replace(/\n {2}apps\/web:[\s\S]*$/, '\n'),
      'package-lock.json': '{}',
    })
    const findings = await lockfileCheck.inspect(ctx(root))
    expect(brief(findings)).toEqual([['manager-ambiguous', 'error', 'open']])
    expect(findings[0].evidence).toEqual([
      { path: 'pnpm-lock.yaml', line: null },
      { path: 'package-lock.json', line: null },
    ])
  })

  it('a manifest range the lock does not record is specifier drift', async () => {
    const root = await repo({
      'package.json': manifest({
        devDependencies: { knip: '^6.1.0', oxlint: '^1.0.0' },
      }),
      'pnpm-lock.yaml': LOCK.replace(/\n {2}apps\/web:[\s\S]*$/, '\n'),
    })
    const findings = await lockfileCheck.inspect(ctx(root))
    expect(brief(findings)).toEqual([['specifier-drift', 'error', 'open']])
    expect(findings[0].actual).toBe(
      'package.json: knip ^6.1.0 (lock has ^6.0.0), oxlint ^1.0.0 (not in the lock)',
    )
  })

  it('a direct dependency pinned by a lock override is not drift', async () => {
    const root = await repo({
      'package.json': manifest({
        devDependencies: { knip: '^6.1.0', '@scope/parser': '^8.75.0' },
      }),
      'pnpm-lock.yaml': `lockfileVersion: '9.0'

overrides:
  knip@<7: ^6.0.0
  '@scope/parser': 8.71.0

importers:

  .:
    devDependencies:
      knip:
        specifier: ^6.0.0
        version: 6.56.0
      '@scope/parser':
        specifier: 8.71.0
        version: 8.71.0
`,
    })
    expect(await lockfileCheck.inspect(ctx(root))).toEqual([])
  })

  it('an npm lock cannot be checked for drift statically: unknown', async () => {
    const root = await repo({
      'package.json': JSON.stringify({ devDependencies: { knip: '^6.0.0' } }),
      'package-lock.json': '{}',
    })
    expect(brief(await lockfileCheck.inspect(ctx(root)))).toEqual([
      ['specifier-drift', 'warn', 'unknown'],
    ])
  })
})

describe('detectPackageManager', () => {
  it('prefers packageManager and lists the other lockfiles as conflicting', async () => {
    const root = await writeTree({
      'package.json': manifest(),
      'pnpm-lock.yaml': '',
      'yarn.lock': '',
    })
    expect(await detectPackageManager(root)).toEqual({
      name: 'pnpm',
      source: 'packageManager',
      version: '12.28.0',
      conflicting: ['yarn.lock'],
    })
  })

  it('falls back to the lockfile, and to null', async () => {
    expect(
      await detectPackageManager(
        await writeTree({ 'package.json': '{}', 'bun.lock': '' }),
      ),
    ).toEqual({ name: 'bun', source: 'lockfile', conflicting: [] })
    expect(
      await detectPackageManager(await writeTree({ 'package.json': '{}' })),
    ).toEqual({ name: null, source: 'lockfile', conflicting: [] })
  })
})
