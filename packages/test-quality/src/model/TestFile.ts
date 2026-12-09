/** A test file as the suite runs it: which project, under which environment. */
export type TestFile = {
  file: string
  project: string
  environment: string
  coverage?: { provider: string; reporters: string[]; enabled: boolean }
}
