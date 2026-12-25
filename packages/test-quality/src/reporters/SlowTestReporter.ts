import { relative } from 'node:path'
import { cwd } from 'node:process'
import type { Reporter, TestModule } from 'vitest/node'

import { slowTestReport } from '@/slow/slowTestReport.js'

/**
 * Vitest reporter that ends a run by naming its slow test files. It prints and
 * never fails: a time depends on the machine's load. Published as
 * `@syntopica/test-quality/slow-tests`, whose default export Vitest loads.
 */
export default class SlowTestReporter implements Reporter {
  onTestRunEnd(modules: readonly TestModule[]): void {
    const report = slowTestReport(
      modules.map((module) => {
        const time = module.diagnostic()
        return {
          file: relative(cwd(), module.moduleId),
          loading:
            (time.environmentSetupDuration +
              time.prepareDuration +
              time.setupDuration +
              time.collectDuration) /
            1000,
          seconds: time.duration / 1000,
          tests: [...module.children.allTests()].map((test) => ({
            name: test.fullName,
            seconds: (test.diagnostic()?.duration ?? 0) / 1000,
          })),
        }
      }),
    )
    if (report !== '') process.stdout.write(`\n${report}`)
  }
}
