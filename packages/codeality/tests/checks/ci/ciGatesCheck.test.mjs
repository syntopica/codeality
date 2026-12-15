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
  it('inline gitleaks and pnpm audit in a manual workflow are manual only', () => {
    const ctx = ctxFor({
      'ci.yml': job('push', 'pnpm check:ci'),
      'security.yml': job(
        'workflow_dispatch',
        'gitleaks detect --redact',
        'pnpm audit --prod',
      ),
    })
    expect(states(ciGatesCheck.inspect(ctx))).toEqual({
      'gate:secrets': 'manual only',
      'gate:audit': 'manual only',
    })
  })

  it('a gate reached only through `|| true` is not enforcing', () => {
    const ctx = ctxFor({
      'ci.yml': job(
        'push',
        'pnpm check:ci || true',
        'gitleaks detect',
        'pnpm audit',
      ),
    })
    const result = states(ciGatesCheck.inspect(ctx))
    expect(result['gate:knip']).toBe('not enforcing')
    expect(result['gate:secrets']).toBeUndefined()
  })

  it('a fully wired automatic workflow has no finding, a missing gate says never invoked', () => {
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
    const findings = ciGatesCheck.inspect(ctx)
    expect(states(findings)).toEqual({ 'gate:knip': 'never invoked' })
    expect(findings[0]).toMatchObject({ subject: 'knip', level: 'error' })
  })

  it('evidence names the workflow and line of a manual-only gate', () => {
    const ctx = ctxFor({
      'ci.yml': job('push', 'pnpm check:ci', 'pnpm audit'),
      'scan.yml': job('workflow_dispatch', 'gitleaks detect'),
    })
    const [finding] = ciGatesCheck.inspect(ctx)
    expect(finding.evidence).toEqual([
      { path: '.github/workflows/scan.yml', line: 6 },
    ])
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
