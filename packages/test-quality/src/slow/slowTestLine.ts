import type { SlowTestFile } from '@/model/SlowTestFile.js'
import { slowestTest } from '@/slow/slowestTest.js'

/** `  13.0 s  a.test.ts  (slowest: 11.0 s, name)`; hooks alone leave no slowest test. */
export const slowTestLine = (file: SlowTestFile): string => {
  const test = slowestTest(file)
  const detail = test
    ? `  (slowest: ${test.seconds.toFixed(1)} s, ${test.name})`
    : ''
  return `${file.seconds.toFixed(1).padStart(6)} s  ${file.file}${detail}`
}
