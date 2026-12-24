import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { applyEdit } from '../../src/install/applyEdit.mjs'
import { planHook } from '../../src/install/planHook.mjs'
import { planLibrary } from '../../src/install/planLibrary.mjs'
import { planLockfile } from '../../src/install/planLockfile.mjs'
import { planMissingPackage } from '../../src/install/planMissingPackage.mjs'
import { planRenovate } from '../../src/install/planRenovate.mjs'
import { finding } from '../doctor/finding.mjs'
import { gitRepo } from '../gitRepo.mjs'

const ctx = { project: { path: 'apps/web' } }
const library = (state, importer = '.') =>
  Object.defineProperty(
    finding({
      id: 'npm:libraries',
      subject: '@syntopica/eslint-config',
      severity: 'warn',
      expected: '^0.6.1',
    }),
    'data',
    { value: { state, importer } },
  )
const shape = (operations) =>
  operations?.map(({ project, action, packages }) => [
    project,
    action,
    packages,
  ])

describe('install planners', () => {
  it('adds a missing package at the catalog range', async () => {
    expect(
      await planMissingPackage(
        ctx,
        finding({
          id: 'npm:packages',
          subject: '@syntopica/prettier-config',
          expected: '^0.3.1',
        }),
      ),
    ).toEqual([
      {
        kind: 'command',
        check: 'npm:packages',
        subject: '@syntopica/prettier-config',
        project: 'apps/web',
        action: 'add',
        packages: ['@syntopica/prettier-config@^0.3.1'],
      },
    ])
  })

  it('updates, adds or reinstalls a library by its state, in its importer', () => {
    expect(
      shape(planLibrary(ctx, library('lock-behind', 'packages/ui'))),
    ).toEqual([
      ['apps/web/packages/ui', 'update', ['@syntopica/eslint-config']],
    ])
    expect(shape(planLibrary(ctx, library('optional-missing')))).toEqual([
      ['apps/web', 'add', ['@syntopica/eslint-config@^0.6.1']],
    ])
    expect(shape(planLibrary(ctx, library('installed-differs')))).toEqual([
      ['apps/web', 'install', undefined],
    ])
    expect(planLibrary(ctx, library('pin-behind'))).toBeNull()
    expect(planLibrary(ctx, library('major-available'))).toBeNull()
    expect(planLibrary(ctx, finding({ id: 'npm:libraries' }))).toBeNull()
  })

  it('plans the script its gate requires together with the suite audit', () => {
    const add = (scripts) =>
      planLibrary(
        { ...ctx, npm: { manifest: { scripts } } },
        Object.defineProperty(
          finding({
            id: 'npm:libraries',
            subject: '@syntopica/test-quality',
            severity: 'warn',
            expected: '^0.8.3',
          }),
          'data',
          { value: { state: 'optional-missing', importer: '.' } },
        ),
      )
    const edits = (operations) =>
      operations
        .filter(({ kind }) => kind === 'file')
        .map(({ path, edit }) => [path, edit.pointer[1], edit.value])
    expect(edits(add({ test: 'vitest run', 'check:ci': 'pnpm test' }))).toEqual(
      [
        ['apps/web/package.json', 'test:audit', 'codeality-test check'],
        ['apps/web/package.json', 'check:ci', 'pnpm test && pnpm test:audit'],
      ],
    )
    expect(edits(add({ test: 'vitest run' }))).toHaveLength(1)
    expect(edits(add({ quality: 'codeality-test check' }))).toEqual([])
  })

  it('reinstalls for a missing or drifting lock only', () => {
    const lock = (subject) => finding({ id: 'npm:lockfile', subject })
    expect(shape(planLockfile(ctx, lock('missing')))).toEqual([
      ['apps/web', 'install', undefined],
    ])
    expect(shape(planLockfile(ctx, lock('specifier-drift')))).toEqual([
      ['apps/web', 'install', undefined],
    ])
    for (const subject of [
      'untracked',
      'manager-mismatch',
      'manager-ambiguous',
    ]) {
      expect(planLockfile(ctx, lock(subject))).toBeNull()
    }
  })

  it('installs hooks through lefthook, and leaves any other setup alone', async () => {
    const root = await gitRepo(await mkdtemp(join(tmpdir(), 'codeality-hook-')))
    const repo = { repo: { root } }
    const missing = finding({
      id: 'hooks',
      subject: 'pre-commit',
      severity: 'warn',
    })
    expect(await planHook(repo, missing)).toBeNull()
    await writeFile(
      join(root, 'lefthook.yml'),
      'pre-commit:\n  commands:\n    lint:\n      run: eslint .\n',
    )
    expect(shape(await planHook(repo, missing))).toEqual([
      ['.', 'hooks', undefined],
    ])
    expect(
      await planHook(repo, finding({ id: 'hooks', subject: 'pre-commit' })),
    ).toBeNull()
  })

  it('adds the release age to a renovate.json, and to no other format', async () => {
    const plan = (path) =>
      planRenovate(
        {},
        finding({
          id: 'renovate',
          subject: 'minimumReleaseAge',
          evidence: [{ path, line: null }],
        }),
      )
    const [operation] = plan('renovate.json')
    expect(applyEdit('{ "extends": [] }\n', operation.edit).text).toContain(
      '"minimumReleaseAge": "3 days"',
    )
    expect(plan('.github/renovate.json5')).toBeNull()
  })
})
