import type { SlowTestFile } from '@/model/SlowTestFile.js'

/** Everything one test file costs a worker: loading it, its hooks and its tests. */
export const slowTestSeconds = (file: SlowTestFile): number =>
  file.loading + file.seconds
