import { describe, expect, it } from 'vitest'

import { auditProject } from '@tests/auditProject.js'
import { fixturePath } from '@tests/fixturePath.js'

// `measure` runs each fixture's vitest with the JSON reporter and the sampler.
describe('codeality-test measure', () => {
  it('measure runs the suite and says which candidate its project keeps from node', () => {
    const { rules, observations } = auditProject('measure', [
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
    expect(byName['node-candidates-unverified']?.evidence).toEqual([
      expect.stringMatching(/src\/pure\.test\.mjs$/),
    ])
    expect(rules).toEqual([])
  }, 120_000)

  it('measure proposes only the candidate that passes under node', () => {
    const { status, rules } = auditProject(
      'measure',
      ['--node-candidates'],
      fixturePath('dom-root'),
    )
    expect(status).toBe(1)
    expect(rules).toContainEqual(
      expect.objectContaining({
        rule: 'dom-environment-unused',
        evidence: [expect.stringMatching(/src\/pure\.test\.mjs$/)],
      }),
    )
  }, 120_000)

  it('measure does not call a file movable when its project kept the DOM', () => {
    const { rules, observations } = auditProject(
      'measure',
      ['--node-candidates'],
      fixturePath('dom-project'),
    )
    expect(rules.map(({ rule }) => rule)).not.toContain(
      'dom-environment-unused',
    )
    expect(observations.map(({ name }) => name)).toContain(
      'node-candidates-unverified',
    )
  }, 120_000)

  it('measure fails with the vitest error when the suite does', () => {
    const { status, rules } = auditProject(
      'measure',
      [],
      fixturePath('failing-suite'),
    )
    expect(status).toBe(1)
    expect(rules).toEqual([
      expect.objectContaining({
        rule: 'suite-failed',
        evidence: expect.arrayContaining([
          expect.stringContaining('./gone.mjs'),
        ]) as string[],
      }),
    ])
  }, 120_000)
})
