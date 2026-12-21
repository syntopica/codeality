import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { ciGatesCheck } from '../../../src/checks/ci/ciGatesCheck.mjs'
import { ciTriggerCheck } from '../../../src/checks/ci/ciTriggerCheck.mjs'
import { parseWorkflow } from '../../../src/ci/parseWorkflow.mjs'
import { traceWorkflows } from '../../../src/ci/traceWorkflows.mjs'

const WIRED = {
  'check:ci':
    'pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm dupes && pnpm knip && pnpm deps:graph && pnpm type-coverage',
  'type-check': 'tsc --noEmit',
  lint: 'eslint . --max-warnings 0',
  'format:check': 'prettier --check .',
  test: 'vitest run',
  dupes: 'baseline-dupes .',
  knip: 'knip',
  'deps:graph': 'depcruise src',
  'type-coverage': 'baseline-type-coverage',
}
const ctxFor = (workflows, scripts = WIRED, deps = {}) => ({
  repo: { root: tmpdir() },
  project: { path: '.', ecosystem: 'npm', adopted: true },
  npm: { scripts, runners: {}, deps },
  ci: traceWorkflows(
    Object.entries(workflows).map(([name, text]) =>
      parseWorkflow({ name, text }),
    ),
  ),
})
const states = (findings) =>
  Object.fromEntries(findings.map((f) => [f.id, f.actual]))
const steps = (...runs) => runs.map((run) => `      - run: ${run}\n`).join('')
const job = (on, ...runs) =>
  `on: ${on}\njobs:\n  ci:\n    runs-on: ubuntu-latest\n    steps:\n${steps(...runs)}`

describe('ci:gates', () => {
  it('inline gitleaks and pnpm audit in a manual workflow are manual only', async () => {
    const ctx = ctxFor({
      'ci.yml': job('push', 'pnpm check:ci'),
      'security.yml': job(
        'workflow_dispatch',
        'gitleaks detect --redact',
        'pnpm audit --prod',
      ),
    })
    expect(states(await ciGatesCheck.inspect(ctx))).toEqual({
      'gate:secrets': 'manual only',
      'gate:audit': 'manual only',
    })
  })

  it('the secret scan of another directory covers a nested project', async () => {
    const inspect = (...runs) => {
      const ctx = ctxFor({ 'ci.yml': job('push', ...runs) })
      ctx.project.path = 'apps/crm'
      return ciGatesCheck.inspect(ctx)
    }
    expect(states(await inspect('bun run secrets:check'))).not.toHaveProperty(
      'gate:secrets',
    )
    expect(states(await inspect('gitleaks version'))).toHaveProperty(
      'gate:secrets',
    )
  })

  it('follows a recursive script into the workspace members', async () => {
    const member = { ...WIRED, 'gate:pkg': 'pnpm check:ci' }
    const scripts = {
      gate: "sh -c 'exec pnpm run gate:run'",
      'gate:run': 'pnpm -r --workspace-concurrency=1 run gate:pkg',
    }
    const inspect = (...members) => {
      const ctx = ctxFor({ 'ci.yml': job('push', 'pnpm gate') }, scripts)
      ctx.npm.members = members
      return ciGatesCheck.inspect(ctx)
    }
    expect(Object.keys(states(await inspect(member, member, {})))).toEqual([
      'gate:secrets',
      'gate:audit',
    ])
    const partial = { ...member, 'check:ci': 'pnpm lint' }
    expect(Object.keys(states(await inspect(member, partial)))).toContain(
      'gate:knip',
    )
  })

  it('a gate reached only through `|| true` is not enforcing', async () => {
    const ctx = ctxFor({
      'ci.yml': job(
        'push',
        'pnpm check:ci || true',
        'gitleaks detect',
        'pnpm audit',
      ),
    })
    const result = states(await ciGatesCheck.inspect(ctx))
    expect(result['gate:knip']).toBe('not enforcing')
    expect(result['gate:secrets']).toBeUndefined()
  })

  it('a fully wired automatic workflow has no finding, a missing gate says never invoked', async () => {
    const scripts = {
      ...WIRED,
      'check:ci': WIRED['check:ci'].replace(' && pnpm knip', ''),
    }
    const ctx = ctxFor(
      {
        'ci.yml': job(
          '[push, pull_request]',
          'pnpm check:ci',
          'gitleaks detect',
          'pnpm audit',
        ),
      },
      scripts,
    )
    const findings = await ciGatesCheck.inspect(ctx)
    expect(states(findings)).toEqual({ 'gate:knip': 'never invoked' })
    expect(findings[0]).toMatchObject({ subject: 'knip', level: 'error' })
  })

  it('a nested project whose gate only a recursive pnpm step at the root names is unknown', async () => {
    const nested = (...runs) => ({
      ...ctxFor({ 'ci.yml': job('[push, pull_request]', ...runs) }),
      project: { path: 'packages/web', ecosystem: 'npm', adopted: true },
    })
    const brief = async (ctx) =>
      Object.fromEntries(
        (await ciGatesCheck.inspect(ctx)).map((f) => [
          f.id,
          [f.level, f.status ?? 'open', f.actual],
        ]),
      )
    const unknown = (command) => [
      'warn',
      'unknown',
      `only a recursive pnpm step at the repository root names it (${command}); workspace membership is not verified statically`,
    ]
    const filtered = await brief(
      nested(
        'pnpm --filter ./packages/web knip',
        'pnpm -r --filter=other dupes',
        'gitleaks detect',
      ),
    )
    expect(filtered['gate:knip']).toEqual(
      unknown('pnpm --filter ./packages/web knip'),
    )
    expect(filtered['gate:dupes']).toEqual(
      unknown('pnpm -r --filter=other dupes'),
    )
    expect(filtered['gate:type-check']).toEqual([
      'error',
      'open',
      'never invoked',
    ])
    // gitleaks at the root reads packages/web as well.
    expect(filtered['gate:secrets']).toBeUndefined()
    // The project's own check:ci is expanded to the gates it runs.
    const recursive = await brief(nested('pnpm -r check:ci'))
    expect(recursive['gate:type-check']).toEqual(unknown('pnpm -r check:ci'))
    expect(recursive['gate:knip']).toEqual(unknown('pnpm -r check:ci'))
    // A plain pnpm step at the root says nothing about packages/web.
    const plain = await brief(nested('pnpm check:ci'))
    expect(plain['gate:knip']).toEqual(['error', 'open', 'never invoked'])
  })

  it('evidence names the workflow and line of a manual-only gate', async () => {
    const ctx = ctxFor({
      'ci.yml': job('push', 'pnpm check:ci', 'pnpm audit'),
      'scan.yml': job('workflow_dispatch', 'gitleaks detect'),
    })
    const [finding] = await ciGatesCheck.inspect(ctx)
    expect(finding.evidence).toEqual([
      { path: '.github/workflows/scan.yml', line: 6 },
    ])
  })

  it('with no automatic CI waived, gates count from manual steps and the pre-push hook', async () => {
    const root = await mkdtemp(join(tmpdir(), 'cq-gates-'))
    await writeFile(
      join(root, 'lefthook.yml'),
      'pre-push:\n  commands:\n    secrets:\n      run: gitleaks detect --redact\n    gate:\n      run: pnpm check:ci\n',
    )
    const waived = {
      ...ctxFor({
        'security.yml': job(
          'workflow_dispatch',
          'gitleaks detect',
          'pnpm audit',
        ),
      }),
      repo: { root },
      waivers: [{ id: 'ci-workflow', reason: 'pre-push runs check:ci' }],
    }
    expect(await ciGatesCheck.inspect(waived)).toEqual([])
    const noCi = {
      ...ctxFor({}),
      repo: { root },
      waivers: [{ id: 'ci:trigger', reason: 'pre-push runs check:ci' }],
    }
    expect(states(await ciGatesCheck.inspect(noCi))).toEqual({
      'gate:audit': 'never invoked',
    })
  })

  it('follows the shell script a pre-push hook runs, but not its comments', async () => {
    const root = await mkdtemp(join(tmpdir(), 'cq-gates-'))
    await mkdir(join(root, 'scripts'))
    await writeFile(
      join(root, 'lefthook.yml'),
      'pre-push:\n  commands:\n    gate:\n      run: bash scripts/gate.sh\n',
    )
    const ctx = {
      ...ctxFor({}),
      repo: { root },
      waivers: [{ id: 'ci:trigger', reason: 'pre-push runs check:ci' }],
    }
    const script = join(root, 'scripts', 'gate.sh')
    await writeFile(script, '# pnpm check:ci is the full gate\npnpm audit\n')
    const commented = states(await ciGatesCheck.inspect(ctx))
    expect(commented['gate:lint']).toBe('never invoked')
    expect(commented).not.toHaveProperty('gate:audit')
    await writeFile(script, 'set -e\npnpm check:ci\npnpm audit\n')
    expect(states(await ciGatesCheck.inspect(ctx))).not.toHaveProperty(
      'gate:lint',
    )
  })

  it('requires ci:trigger', () => {
    expect(ciGatesCheck.requires).toEqual(['ci:trigger'])
  })
})

describe('ci:trigger', () => {
  it('no automatic workflow at all is an error', () => {
    const findings = ciTriggerCheck.inspect(
      ctxFor({ 'security.yml': job('workflow_dispatch', 'gitleaks detect') }),
    )
    expect(findings).toMatchObject([{ id: 'ci:trigger', level: 'error' }])
    expect(
      ciTriggerCheck.inspect(
        ctxFor({ 'ci.yml': job('push', 'pnpm check:ci') }),
      ),
    ).toEqual([])
  })
})
