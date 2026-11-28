import type { TestDuration } from '@/model/TestDuration.js'
import type { VitestJsonReport } from '@/model/VitestJsonReport.js'

/** Seconds each individual test took, slowest first; tests with no duration are skipped. */
export const testDurations = (report: VitestJsonReport): TestDuration[] =>
  report.testResults
    .flatMap((result) =>
      (result.assertionResults ?? []).flatMap((test) =>
        typeof test.duration === 'number'
          ? [
              {
                name: `${result.name} > ${test.fullName}`,
                seconds: test.duration / 1000,
              },
            ]
          : [],
      ),
    )
    .sort((a, b) => b.seconds - a.seconds)
