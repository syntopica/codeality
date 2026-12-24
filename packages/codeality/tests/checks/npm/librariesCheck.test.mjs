import { describe, expect, it } from 'vitest'

import { librariesCheck } from '../../../src/checks/npm/librariesCheck.mjs'
import { npmPackagesCheck } from '../../../src/doctor/npmPackagesCheck.mjs'
import { writeTree } from '../../npm/writeTree.mjs'

const catalogs = {
  npm: { '@syntopica/eslint-config': '^0.10.2' },
  'npm-optional': { '@syntopica/test-quality': '^0.8.1' },
}
const registry = (versions) => async (_ecosystem, name) =>
  versions[name] === undefined
    ? {
        version: '0.0.0',
        source: 'catalog',
        status: 'unknown',
        reason: 'registry.npmjs.org answered HTTP 503',
      }
    : { version: versions[name], source: 'registry', status: 'ok' }
const lock = (importers) =>
  `lockfileVersion: '9.0'\n\nimporters:\n${Object.entries(importers)
    .map(
      ([path, deps]) =>
        `  ${path}:\n    devDependencies:\n${Object.entries(deps)
          .map(
            ([name, [specifier, version]]) =>
              `      '${name}':\n        specifier: ${specifier}\n        version: ${version}\n`,
          )
          .join('')}`,
    )
    .join('\n')}`
const ctxFor = (abs, lookup) => ({
  project: { path: '.', abs, ecosystem: 'npm', adopted: true },
  catalogs,
  lookup,
})
const brief = (findings) =>
  findings.map((f) => [f.id, f.subject, f.level, f.status ?? 'open'])

describe('npm:libraries', () => {
  it('a monorepo declaring the baseline only in apps/web reports nothing missing', async () => {
    const root = await writeTree({
      'package.json': { name: 'mono', private: true },
      'pnpm-workspace.yaml': "packages:\n  - 'apps/*'\n",
      'apps/web/package.json': {
        devDependencies: { '@syntopica/eslint-config': '^0.10.2' },
      },
      'pnpm-lock.yaml': lock({
        'apps/web': { '@syntopica/eslint-config': ['^0.10.2', '0.10.2'] },
      }),
      'apps/web/node_modules/@syntopica/eslint-config/package.json': {
        version: '0.10.2',
      },
    })
    const ctx = ctxFor(root, registry({ '@syntopica/eslint-config': '0.10.2' }))
    expect(await librariesCheck.inspect(ctx)).toEqual([])
    const npmCtx = { ...ctx, npm: { manifest: { name: 'mono' } } }
    expect(await npmPackagesCheck.inspect(npmCtx)).toEqual([])
  })

  it('asks for lefthook only where no other git hooks are set up', async () => {
    const missing = async (manifest) => {
      const abs = await writeTree({ 'package.json': manifest })
      const ctx = {
        ...ctxFor(abs, registry({ lefthook: '2.1.10' })),
        catalogs: { npm: { lefthook: '^2.1.10' } },
        npm: { manifest },
      }
      const findings = await npmPackagesCheck.inspect(ctx)
      return findings.map((finding) => finding.subject)
    }
    expect(await missing({ name: 'x' })).toEqual(['lefthook'])
    expect(
      await missing({ name: 'x', 'simple-git-hooks': { 'pre-push': 'true' } }),
    ).toEqual([])
  })

  it('a range that admits the registry latest with an older lock is lock-behind', async () => {
    const root = await writeTree({
      'package.json': {
        devDependencies: {
          '@syntopica/eslint-config': '^0.10.2',
          '@syntopica/test-quality': '^0.8.0',
          vitest: '^5.0.0',
        },
      },
      'pnpm-lock.yaml': lock({
        '.': {
          '@syntopica/eslint-config': ['^0.10.2', '0.10.2'],
          '@syntopica/test-quality': ['^0.8.0', '0.8.0'],
        },
      }),
      'node_modules/@syntopica/eslint-config/package.json': {
        version: '0.10.2',
      },
      'node_modules/@syntopica/test-quality/package.json': { version: '0.8.0' },
    })
    const findings = await librariesCheck.inspect(
      ctxFor(
        root,
        registry({
          '@syntopica/eslint-config': '0.10.2',
          '@syntopica/test-quality': '0.8.1',
        }),
      ),
    )
    expect(brief(findings)).toEqual([
      ['npm:libraries', '@syntopica/test-quality', 'warn', 'open'],
    ])
    expect(findings[0]).toMatchObject({
      actual: 'lock-behind: package.json locks 0.8.0, ^0.8.0 admits 0.8.1',
      expected: '0.8.1',
    })
  })

  it('an unanswered registry makes freshness unknown, not a pass', async () => {
    const root = await writeTree({
      'package.json': {
        devDependencies: { '@syntopica/eslint-config': '^0.10.2' },
      },
      'pnpm-lock.yaml': lock({
        '.': { '@syntopica/eslint-config': ['^0.10.2', '0.10.2'] },
      }),
    })
    const findings = await librariesCheck.inspect(ctxFor(root, registry({})))
    expect(brief(findings)).toEqual([
      ['npm:libraries', '@syntopica/eslint-config', 'warn', 'unknown'],
    ])
    expect(findings[0].actual).toContain('HTTP 503')
  })

  it('vitest without @syntopica/test-quality is optional-missing', async () => {
    const root = await writeTree({
      'package.json': {
        devDependencies: {
          '@syntopica/eslint-config': '^0.10.2',
          vitest: '^5.0.0',
        },
      },
    })
    const findings = await librariesCheck.inspect(
      ctxFor(root, registry({ '@syntopica/eslint-config': '0.10.2' })),
    )
    expect(brief(findings)).toEqual([
      ['npm:libraries', '@syntopica/test-quality', 'warn', 'open'],
    ])
    expect(findings[0].actual).toBe(
      'optional-missing: vitest is declared, @syntopica/test-quality is not',
    )
  })

  it('installed differs from the lock, and a newer major is info', async () => {
    const root = await writeTree({
      'package.json': {
        devDependencies: { '@syntopica/eslint-config': '^0.10.2' },
      },
      'pnpm-lock.yaml': lock({
        '.': { '@syntopica/eslint-config': ['^0.10.2', '0.10.2'] },
      }),
      'node_modules/@syntopica/eslint-config/package.json': {
        version: '0.10.1',
      },
    })
    const findings = await librariesCheck.inspect(
      ctxFor(root, registry({ '@syntopica/eslint-config': '0.11.0' })),
    )
    expect(findings.map((f) => [f.level, f.actual])).toEqual([
      ['warn', 'installed-differs: node_modules has 0.10.1, the lock 0.10.2'],
      [
        'info',
        'major-available: 0.11.0 is outside ^0.10.2; blocked: no migration record covers it',
      ],
    ])
    expect(findings[1].fix).toBeUndefined()
  })

  it('an exact pin behind a compatible release is pin-behind, not a major', async () => {
    const root = await writeTree({
      'package.json': {
        devDependencies: {
          '@syntopica/eslint-config': '0.10.2',
          '@syntopica/test-quality': '^0.7.0',
        },
      },
    })
    const findings = await librariesCheck.inspect(
      ctxFor(
        root,
        registry({
          '@syntopica/eslint-config': '0.10.3',
          '@syntopica/test-quality': '0.8.1',
        }),
      ),
    )
    expect(findings.map((f) => [f.subject, f.level, f.actual])).toEqual([
      [
        '@syntopica/eslint-config',
        'warn',
        'pin-behind: 0.10.2 excludes 0.10.3, a compatible release',
      ],
      [
        '@syntopica/test-quality',
        'info',
        'major-available: 0.8.1 is outside ^0.7.0; blocked: no migration record covers it',
      ],
    ])
  })

  it('a major with migration records names them instead of blocking', async () => {
    const root = await writeTree({
      'package.json': {
        devDependencies: { '@syntopica/test-quality': '^0.7.0' },
      },
    })
    const findings = await librariesCheck.inspect({
      ...ctxFor(root, registry({ '@syntopica/test-quality': '0.8.1' })),
      catalogs: {
        ...catalogs,
        migrations: [
          {
            id: 'tq-0.8.0',
            package: '@syntopica/test-quality',
            version: '0.8.0',
          },
          {
            id: 'tq-0.7.1',
            package: '@syntopica/test-quality',
            version: '0.7.1',
          },
          { id: 'other', package: '@syntopica/db-quality', version: '0.8.0' },
        ],
      },
    })
    expect(findings.map((f) => [f.level, f.actual])).toEqual([
      [
        'info',
        'major-available: 0.8.1 is outside ^0.7.0; migration records: tq-0.8.0',
      ],
    ])
  })
})
