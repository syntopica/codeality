import type { SlowTestFile } from '@/model/SlowTestFile.js'

/** The test of a file that took longest, if the file ran any. */
export const slowestTest = (
  file: SlowTestFile,
): SlowTestFile['tests'][number] | undefined =>
  file.tests.toSorted((a, b) => b.seconds - a.seconds)[0]
