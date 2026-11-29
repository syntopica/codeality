import type { Observation } from '@/model/Observation.js'
import type { VitestRun } from '@/model/VitestRun.js'

/**
 * What collecting coverage adds to the suite's wall time, from two runs of
 * the same suite. Not a finding: a coverage gate may be worth its cost, and
 * the number only says what the gate costs and where it runs. Two runs that
 * exited differently did different work (a failed coverage threshold, a test
 * that failed in one run only), so their wall times are not compared.
 */
export const coverageOverhead = (
  withCoverage: VitestRun,
  withoutCoverage: VitestRun,
): Observation[] => {
  const evidence = [
    `without coverage: ${withoutCoverage.wallSeconds.toFixed(1)} s, exit ${String(withoutCoverage.exitCode)}`,
    `with coverage: ${withCoverage.wallSeconds.toFixed(1)} s, exit ${String(withCoverage.exitCode)}`,
  ]
  if (withCoverage.exitCode !== withoutCoverage.exitCode) {
    return [
      {
        name: 'coverage-overhead',
        message:
          'not measured: the runs with and without coverage exited differently, so their wall times are not comparable',
        evidence,
      },
    ]
  }
  const extra = withCoverage.wallSeconds - withoutCoverage.wallSeconds
  const share =
    withoutCoverage.wallSeconds > 0
      ? (extra / withoutCoverage.wallSeconds) * 100
      : 0
  return [
    {
      name: 'coverage-overhead',
      message: `coverage adds ${extra.toFixed(1)} s (${share.toFixed(0)}%) to the wall time`,
      evidence,
    },
  ]
}
