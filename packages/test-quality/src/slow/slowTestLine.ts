import type { SlowTestFile } from '@/model/SlowTestFile.js'
import { slowestTest } from '@/slow/slowestTest.js'
import { slowTestSeconds } from '@/slow/slowTestSeconds.js'

/**
 * `  13.0 s  a.test.ts  (loading 4.0 s, hooks 1.0 s, tests: 3, slowest 6.0 s, name)`:
 * where the time of a slow file goes, so its reader knows what to change.
 * Loading and hooks appear from one second.
 */
export const slowTestLine = (file: SlowTestFile): string => {
  const test = slowestTest(file)
  const hooks =
    file.seconds - file.tests.reduce((sum, { seconds }) => sum + seconds, 0)
  const parts = [
    ...(file.loading >= 1 ? [`loading ${file.loading.toFixed(1)} s`] : []),
    ...(hooks >= 1 ? [`hooks ${hooks.toFixed(1)} s`] : []),
    ...(test
      ? [
          `tests: ${String(file.tests.length)}, slowest ${test.seconds.toFixed(1)} s, ${test.name}`,
        ]
      : []),
  ]
  const detail = parts.length > 0 ? `  (${parts.join(', ')})` : ''
  return `${slowTestSeconds(file).toFixed(1).padStart(6)} s  ${file.file}${detail}`
}
