import type { Observation } from '@/model/Observation.js'
import type { VitestJsonReport } from '@/model/VitestJsonReport.js'

/** Actual retries, including failures that exhausted their retry budget. */
export const retriedTests = (
  report: VitestJsonReport | null,
): Observation[] => {
  const evidence = report?.testResults.flatMap((file) =>
    (file.assertionResults ?? []).flatMap((test) => {
      const retries = test.meta?.codealityRetryCount ?? 0
      return retries > 0
        ? [
            `${file.name} > ${test.fullName}: ${test.status} (retries: ${String(retries)})`,
          ]
        : []
    }),
  )
  if (!evidence?.length) return []
  return [
    {
      name: 'retried-tests',
      message:
        'tests that needed another attempt; a pass after a retry is flaky',
      evidence,
    },
  ]
}
