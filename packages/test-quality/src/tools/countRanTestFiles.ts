import type { VitestJsonReport } from '@/model/VitestJsonReport.js'

/** The files where a test passed or failed: one that only skipped or listed todos reached nothing. */
export const countRanTestFiles = (report: VitestJsonReport): number =>
  report.testResults.filter((file) =>
    file.assertionResults?.some((test) =>
      ['passed', 'failed'].includes(test.status),
    ),
  ).length
