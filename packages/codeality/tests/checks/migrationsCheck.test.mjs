import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { migrationsCheck } from '../../src/checks/migrationsCheck.mjs'
import { parseWorkflow } from '../../src/ci/parseWorkflow.mjs'
import { traceWorkflows } from '../../src/ci/traceWorkflows.mjs'

const RECORDS = JSON.parse(
  await (
    await import('node:fs/promises')
  ).readFile(
    new URL('../../../test-quality/migrations.json', import.meta.url),
    'utf8',
  ),
)
const monorepo = async ({ audit, manifest = {}, stamp }) => {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'cq-migrations-')))
  const files = {
    'package.json': JSON.stringify({
      devDependencies: { '@syntopica/test-quality': '^0.8.1', turbo: '^2.0.0' },
      ...manifest,
    }),
    'node_modules/@syntopica/test-quality/package.json': JSON.stringify({
      name: '@syntopica/test-quality',
      version: '0.8.1',
    }),
    ...(stamp ? { '.baseline-versions.json': JSON.stringify(stamp) } : {}),
  }
  for (const [path, text] of Object.entries(files)) {
    await mkdir(dirname(join(root, path)), { recursive: true })
    await writeFile(join(root, path), text)
  }
  const scripts = {
    'check:ci': 'pnpm lint && pnpm test:audit',
    lint: 'eslint .',
    'test:audit': audit,
  }
  const workflow = parseWorkflow({
    name: 'ci.yml',
    text: 'on: push\njobs:\n  ci:\n    runs-on: ubuntu-latest\n    steps:\n      - run: pnpm check:ci\n',
  })
  return {
    repo: { root },
    project: { path: '.', ecosystem: 'npm', adopted: true, abs: root },
    catalogs: { migrations: RECORDS },
    npm: {
      scripts,
      runners: {},
      manifest: JSON.parse(files['package.json']),
    },
    ci: traceWorkflows([workflow]),
    waivers: [],
  }
}
const subjects = async (ctx) =>
  (await migrationsCheck.inspect(ctx)).map((f) => [
    f.subject,
    f.level ?? 'error',
    f.status ?? 'open',
  ])

describe('migration', () => {
  it('a monorepo root without vitest running plain check misses the 0.8.1 step', async () => {
    const ctx = await monorepo({ audit: 'codeality-test check' })
    const findings = await migrationsCheck.inspect(ctx)
    expect(findings.map((f) => f.subject)).toEqual([
      'test-quality-0.8.1-per-project',
    ])
    expect(findings[0]).toMatchObject({ id: 'migration', level: 'error' })
    expect(findings[0].expected).toMatch(/--project/)
  })

  it('counts what the pre-push hook runs, without any CI', async () => {
    const ctx = await monorepo({
      audit: 'codeality-test --project apps/web check',
    })
    const manual = { ...ctx, ci: traceWorkflows([]) }
    expect(await subjects(manual)).toHaveLength(2)
    await writeFile(
      join(ctx.repo.root, 'lefthook.yml'),
      'pre-push:\n  commands:\n    gate:\n      run: pnpm check:ci\n',
    )
    expect(await subjects(manual)).toEqual([])
  })

  it('running check per project clears it', async () => {
    const ctx = await monorepo({
      audit: 'codeality-test --project apps/web check',
    })
    expect(await subjects(ctx)).toEqual([])
  })

  it('a root with its own vitest does not need --project', async () => {
    const ctx = await monorepo({
      audit: 'codeality-test check',
      manifest: {
        devDependencies: {
          '@syntopica/test-quality': '^0.8.1',
          vitest: '^4.0.0',
        },
      },
    })
    expect(await subjects(ctx)).toEqual([])
  })

  it('no audit at all misses both, and a waiver is the manual receipt for 0.8.0', async () => {
    const ctx = await monorepo({ audit: 'echo skipped' })
    expect((await subjects(ctx)).map(([subject]) => subject)).toEqual([
      'test-quality-0.8.0-run-check',
      'test-quality-0.8.1-per-project',
    ])
    const receipted = {
      ...ctx,
      waivers: [
        {
          id: 'migration:test-quality-0.8.0-run-check',
          reason: 'runs elsewhere',
        },
      ],
    }
    expect((await subjects(receipted)).map(([subject]) => subject)).toEqual([
      'test-quality-0.8.1-per-project',
    ])
  })

  it('stamping the shown notes does not close an undone migration', async () => {
    const ctx = await monorepo({
      audit: 'echo skipped',
      stamp: { '@syntopica/test-quality': '0.8.1' },
    })
    expect((await subjects(ctx)).map(([subject]) => subject)).toEqual([
      'test-quality-0.8.0-run-check',
      'test-quality-0.8.1-per-project',
    ])
  })

  it('covers a package that only a workspace member declares', async () => {
    const ctx = await monorepo({
      audit: 'echo skipped',
      manifest: { devDependencies: {}, workspaces: ['packages/*'] },
    })
    const root = ctx.project.abs
    await rm(join(root, 'node_modules'), { recursive: true })
    const write = async (path, text) => {
      await mkdir(dirname(join(root, path)), { recursive: true })
      await writeFile(join(root, path), text)
    }
    const devDependencies = {
      '@syntopica/test-quality': '^0.8.1',
      vitest: '^5.0.0',
    }
    for (const member of ['a', 'b']) {
      await write(
        `packages/${member}/package.json`,
        JSON.stringify({ devDependencies }),
      )
    }
    expect(await subjects(ctx)).toEqual([
      ['@syntopica/test-quality', 'warn', 'unknown'],
    ])
    await write(
      'pnpm-lock.yaml',
      `lockfileVersion: '9.0'
importers:
  packages/a:
    devDependencies:
      '@syntopica/test-quality':
        specifier: ^0.8.1
        version: 0.8.1(vitest@5.1.2)
`,
    )
    // Not the per-project step: the member that declares it has vitest.
    const locked = await migrationsCheck.inspect(ctx)
    expect(locked.map((finding) => finding.subject)).toEqual([
      'test-quality-0.8.0-run-check',
    ])
    expect(locked[0].evidence[0].path).toBe('packages/a/package.json')
    await rm(join(root, 'pnpm-lock.yaml'))
    await write(
      'node_modules/@syntopica/test-quality/package.json',
      JSON.stringify({ version: '0.8.0' }),
    )
    expect(await subjects(ctx)).toEqual([
      ['test-quality-0.8.0-run-check', 'error', 'open'],
    ])
  })

  it('a record with an unknown predicate is unknown, not a crash', async () => {
    const ctx = await monorepo({ audit: 'codeality-test check' })
    const broken = {
      ...ctx,
      catalogs: {
        migrations: [
          {
            id: 'broken',
            package: '@syntopica/test-quality',
            version: '0.8.1',
            summary: 'x',
            applies: { shellRuns: 'true' },
            verify: { fileExists: 'x' },
          },
        ],
      },
    }
    expect(await subjects(broken)).toEqual([['broken', 'warn', 'unknown']])
  })

  it('a fresh clone without node_modules reads the locked version', async () => {
    const ctx = await monorepo({ audit: 'codeality-test check' })
    await rm(join(ctx.project.abs, 'node_modules'), { recursive: true })
    await writeFile(
      join(ctx.project.abs, 'pnpm-lock.yaml'),
      `lockfileVersion: '9.0'

importers:

  .:
    devDependencies:
      '@syntopica/test-quality':
        specifier: ^0.8.1
        version: 0.8.1(vitest@5.1.2)
`,
    )
    expect((await subjects(ctx)).map(([subject]) => subject)).toEqual([
      'test-quality-0.8.1-per-project',
    ])
  })

  it('a declared package neither installed nor locked is unknown', async () => {
    const ctx = await monorepo({ audit: 'codeality-test check' })
    await rm(join(ctx.project.abs, 'node_modules'), { recursive: true })
    expect(await subjects(ctx)).toEqual([
      ['@syntopica/test-quality', 'warn', 'unknown'],
    ])
  })
})
