import { describe, expect, it } from 'vitest'

import { configCheck } from '../../../src/checks/npm/configCheck.mjs'
import { briefFindings } from '../briefFindings.mjs'
import { projectCtx } from '../projectCtx.mjs'

const wired = {
  'package.json': '{ "name": "x" }',
  'prettier.config.mjs':
    "import base from '@syntopica/prettier-config'\nexport default base\n",
  'knip.config.ts':
    "import { createKnipConfig } from '@syntopica/quality-config/knip'\n",
  '.dependency-cruiser.cjs':
    "jiti('@syntopica/quality-config/dependency-cruiser')\n",
  'commitlint.config.mjs':
    "export default { extends: ['@commitlint/config-conventional'] }\n",
  '.oxlintrc.json': '{ "categories": { "correctness": "deny" } }',
}
const run = async (files, options) =>
  configCheck.inspect(await projectCtx({ ...wired, ...files }, options))
const pkg = (value) => JSON.stringify({ name: 'x', ...value })

describe('npm:config', () => {
  it('passes a project whose configs build on the baseline', async () => {
    expect(await run({})).toEqual([])
  })

  it('names each config that is missing, and what install creates', async () => {
    const findings = await configCheck.inspect(
      await projectCtx({ 'package.json': pkg({}) }),
    )
    expect(briefFindings(findings)).toEqual([
      'commitlint error',
      'dependency-cruiser error',
      'knip error',
      'oxlint error',
      'prettier error',
    ])
    expect(findings.every((finding) => finding.data.create)).toBe(true)
  })

  it('installs what a created config imports, though a member declares it', async () => {
    const ctx = await projectCtx({
      'package.json': pkg({ workspaces: ['apps/*'] }),
      'apps/web/package.json': pkg({
        devDependencies: { '@syntopica/prettier-config': '^0.3.1' },
      }),
    })
    ctx.catalogs = {
      npm: {
        '@syntopica/prettier-config': '^0.3.1',
        '@syntopica/quality-config': '^0.17.0',
      },
    }
    const findings = await configCheck.inspect(ctx)
    const plans = await Promise.all(
      findings.map((finding) => configCheck.plan(ctx, finding, {})),
    )
    const added = (subject) =>
      plans[findings.findIndex((finding) => finding.subject === subject)]
        .filter(({ action }) => action === 'add')
        .flatMap(({ packages }) => packages.map((spec) => spec.split('@')[1]))
    expect(added('prettier')).toContain('syntopica/prettier-config')
    expect(added('dependency-cruiser')).toContain('syntopica/quality-config')
  })

  it('asks a nested project for no commitlint config', async () => {
    const findings = await configCheck.inspect(
      await projectCtx(
        { 'apps/web/package.json': pkg({}) },
        { project: 'apps/web' },
      ),
    )
    expect(findings.map((finding) => finding.subject)).not.toContain(
      'commitlint',
    )
  })

  it('tells a config of its own from one it cannot follow', async () => {
    expect(
      briefFindings(
        await run({
          'knip.config.ts': 'export default { entry: [] }\n',
          'prettier.config.mjs':
            "import base from './tools/prettier.mjs'\nexport default base\n",
        }),
      ),
    ).toEqual(['knip error', 'prettier warn:unknown'])
  })

  it('reads the package.json key of a tool', async () => {
    const files = {
      ...wired,
      'package.json': pkg({ prettier: '@syntopica/prettier-config' }),
    }
    delete files['prettier.config.mjs']
    expect(await configCheck.inspect(await projectCtx(files))).toEqual([])
  })

  it('keeps oxlint correctness denied', async () => {
    const [finding] = await run({
      '.oxlintrc.json': '{ "categories": { "correctness": "warn" } }',
    })
    expect(finding.actual).toBe('categories.correctness is warn')
  })

  it('reports a looser jscpd setting, not a stricter one', async () => {
    expect(
      briefFindings(
        await run({
          '.jscpd.json': '{ "threshold": 0.5, "minTokens": 120 }',
          'package.json': pkg({
            scripts: { dupes: 'baseline-dupes . --threshold 2' },
          }),
        }),
      ),
    ).toEqual(['jscpd.minTokens error', 'jscpd.threshold error'])
  })

  it('shows a lowered type-coverage floor as info', async () => {
    expect(
      briefFindings(
        await run({
          'package.json': pkg({
            scripts: {
              'type-coverage': 'baseline-type-coverage --at-least 97',
            },
          }),
        }),
      ),
    ).toEqual(['type-coverage info'])
  })

  it('needs a provider when Vitest measures coverage', async () => {
    const scripts = { test: 'vitest run --coverage' }
    expect(
      briefFindings(
        await run({
          'package.json': pkg({ scripts, devDependencies: { vitest: '5' } }),
        }),
      ),
    ).toEqual(['coverage-provider error'])
    expect(
      await run({
        'package.json': pkg({
          scripts,
          devDependencies: { vitest: '5', '@vitest/coverage-v8': '5' },
        }),
      }),
    ).toEqual([])
  })

  it('plans the script of a declared suite audit that nothing runs', async () => {
    const devDependencies = { '@syntopica/test-quality': '^0.8.3' }
    const project = async (scripts, files = {}) => {
      const ctx = await projectCtx({
        ...wired,
        'package.json': pkg({ devDependencies, scripts }),
        ...files,
      })
      return { ctx, findings: await configCheck.inspect(ctx) }
    }
    const { ctx, findings } = await project({ test: 'vitest run' })
    expect(briefFindings(findings)).toEqual(['test-audit warn'])
    const operations = await configCheck.plan(ctx, findings[0], {})
    expect(operations.map(({ edit }) => [edit.pointer, edit.value])).toEqual([
      [['scripts', 'test:audit'], 'codeality-test check'],
    ])

    const quiet = [
      await project({ 'test:audit': 'codeality-test check' }),
      await project(
        {},
        {
          '.github/workflows/ci.yml':
            'on: push\njobs:\n  a:\n    steps:\n      - run: pnpm exec codeality-test check\n',
        },
      ),
    ]
    for (const result of quiet) expect(result.findings).toEqual([])
  })

  it('reports advisory waivers that expired or say nothing', async () => {
    expect(
      briefFindings(
        await run({
          '.baseline-advisories.json': JSON.stringify({
            old: { reason: 'r', expires: '2026-12-15' },
            mute: { expires: '2027-01-01' },
            today: { reason: 'r', expires: '2026-12-16' },
            never: { reason: 'r' },
          }),
        }),
      ),
    ).toEqual([
      'advisory:mute error',
      'advisory:never error',
      'advisory:old error',
    ])
  })
})
