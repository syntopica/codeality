/**
 * One test file of a finished run: the seconds before its first test (the
 * environment, the setup files and the imports), those of its tests and hooks,
 * and each test's own.
 */
export type SlowTestFile = {
  file: string
  loading: number
  seconds: number
  tests: { name: string; seconds: number }[]
}
