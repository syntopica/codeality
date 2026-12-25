import { SLOW_TEST_LIMITS } from '@/model/SLOW_TEST_LIMITS.js'
import type { SlowTestFile } from '@/model/SlowTestFile.js'
import { slowestTest } from '@/slow/slowestTest.js'
import { slowTestLine } from '@/slow/slowTestLine.js'
import { slowTestSeconds } from '@/slow/slowTestSeconds.js'

/**
 * The closing notice of a run with slow tests, slowest first, or nothing. It
 * gives their share of the test time, so one file worth fixing stands out from
 * a suite that is slow all over.
 */
export const slowTestReport = (files: SlowTestFile[]): string => {
  const slow = files
    .filter(
      (file) =>
        slowTestSeconds(file) >= SLOW_TEST_LIMITS.fileSeconds ||
        (slowestTest(file)?.seconds ?? 0) >= SLOW_TEST_LIMITS.testSeconds,
    )
    .sort((a, b) => slowTestSeconds(b) - slowTestSeconds(a))
  if (slow.length === 0) return ''
  const sum = (of: SlowTestFile[]) =>
    of.reduce((total, file) => total + slowTestSeconds(file), 0)
  const share = Math.round((100 * sum(slow)) / sum(files))
  const subject =
    slow.length === 1
      ? '1 slow test file takes'
      : `${String(slow.length)} slow test files take`
  const rest = slow.length - SLOW_TEST_LIMITS.shown
  return [
    `slow tests: ${subject} ${String(share)}% of the test time. Speed up the first ones, or record them in the backlog, without removing a check:`,
    ...slow.slice(0, SLOW_TEST_LIMITS.shown).map(slowTestLine),
    ...(rest > 0 ? [`          and ${String(rest)} more`] : []),
    '  slow test: a real wait (sleep, retry delay, lock timeout) or work repeated per case',
    '  loading: import less than a whole index or app; hooks: share the setup that no test changes',
    '',
  ].join('\n')
}
