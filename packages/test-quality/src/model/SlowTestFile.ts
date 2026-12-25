/** One test file of a finished run: the seconds of its tests and hooks, and each test's own. */
export type SlowTestFile = {
  file: string
  seconds: number
  tests: { name: string; seconds: number }[]
}
