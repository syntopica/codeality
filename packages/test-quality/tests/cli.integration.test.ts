import { execFileSync, spawnSync } from 'node:child_process'
import { copyFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import type { Finding } from '@/model/Finding.js'
import type { Observation } from '@/model/Observation.js'

const bin = fileURLToPath(new URL('../bin/codeality-test.mjs', import.meta.url))
const fixture = fileURLToPath(new URL('fixtures/suite', import.meta.url))
const domSetupFixture = fileURLToPath(
  new URL('fixtures/node-dom-setup', import.meta.url),
)

const audit = (
  command: string,
  args: string[] = [],
  project = fixture,
): {
  status: number | null
  rules: Finding[]
  observations: Observation[]
} => {
  const run = spawnSync(
    'node',
    [bin, '--project', project, command, '--json', ...args],
    {
      encoding: 'utf8',
    },
  )
  const report = JSON.parse(run.stdout) as {
    findings: Finding[]
    observations: Observation[]
  }
  return {
    status: run.status,
    rules: report.findings,
    observations: report.observations,
  }
}

// The real path: the inventory probe loads the fixture's own vitest config,
// and `measure` runs its vitest with the JSON reporter and the RSS sampler.
describe('codeality-test', () => {
  beforeAll(() => {
    copyFileSync(join(fixture, 'manifest.json'), join(fixture, 'package.json'))
    execFileSync('pnpm', ['build'], {
      cwd: fileURLToPath(new URL('..', import.meta.url)),
      stdio: 'ignore',
    })
  }, 60_000)
  afterAll(() => {
    rmSync(join(fixture, 'package.json'), { force: true })
  })

  it('check finds the doubled include, the DOM-free file and the cold hook', () => {
    const { status, rules, observations } = audit('check')
    expect(status).toBe(1)
    expect(new Set(rules.map((f) => f.severity))).toEqual(new Set(['error']))
    expect(observations.map((o) => o.name)).toEqual([
      'dom-environment-candidates',
      'coverage-config',
      'hook-html-coverage',
      'hook-runs-full-gate',
      'hook-runs-coverage',
    ])
    expect(
      observations.find((entry) => entry.name === 'hook-html-coverage')
        ?.evidence,
    ).toEqual(
      expect.arrayContaining([
        'pre-push: dom (v8); vitest run --coverage',
        'pre-push: node (v8); vitest run --coverage',
      ]),
    )
    const byRule = Object.fromEntries(rules.map((f) => [f.rule, f.evidence]))
    // The root include reaches both projects, so both files run twice.
    expect(byRule['duplicate-file-run']).toEqual([
      expect.stringMatching(/src\/dom\.test\.mjs \(dom, node\)$/),
      expect.stringMatching(/src\/pure\.test\.mjs \(dom, node\)$/),
    ])
    // A source scan is a guess: reported, but only `measure` can fail on it.
    expect(byRule['dom-environment-unused']).toBeUndefined()
    expect(observations[0]?.evidence).toEqual([
      expect.stringMatching(/src\/pure\.test\.mjs$/),
    ])
    expect(byRule['uncached-hook-lint']).toEqual([
      'check:ci: eslint without --cache',
      'check:ci: prettier without --cache',
    ])
  }, 60_000)

  it("check reads each project's setup files and flags DOM imports under node", () => {
    const { status, rules } = audit('check', [], domSetupFixture)
    expect(status).toBe(1)
    expect(rules).toEqual([
      expect.objectContaining({
        rule: 'node-project-dom-setup',
        evidence: [
          expect.stringMatching(
            /^node: .*src\/setup\.mjs imports @testing-library\/jest-dom\/vitest$/,
          ),
        ],
      }),
    ])
  }, 60_000)

  it('measure runs the suite and confirms the candidate under node', () => {
    const { rules, observations } = audit('measure', [
      '--node-candidates',
      '--',
      '--project',
      'node',
    ])
    const byName = Object.fromEntries(observations.map((o) => [o.name, o]))
    expect(byName['suite-run']?.message).toMatch(/^vitest exited 0 after/)
    expect(byName['slowest-files']?.evidence).toHaveLength(2)
    expect(byName['retried-tests']?.evidence).toContainEqual(
      expect.stringContaining('passes on retry: passed (retries: 1)'),
    )
    expect(byName['memory-use']?.message).toMatch(/peaked at \d+ MB/)
    expect(byName['phase-shares']?.evidence).toContainEqual(
      expect.stringMatching(/^tests \d+%$/),
    )
    expect(byName['worker-processes']?.message).toMatch(
      /^\d+ processes were seen /,
    )
    expect(byName['host-load']?.message).toMatch(/on \d+ CPUs/)
    const byRule = Object.fromEntries(rules.map((f) => [f.rule, f]))
    expect(byRule['dom-environment-unused']?.message).toBe(
      '1 of 1 candidate files pass under node and still run under a DOM environment',
    )
  }, 120_000)
})
