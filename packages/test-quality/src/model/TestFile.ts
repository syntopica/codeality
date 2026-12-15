/** A test file as the suite runs it: which project, under which environment. */
export type TestFile = {
  file: string
  project: string
  environment: string
  /** The project's setup files, as vitest resolved them: each runs before every file. */
  setupFiles?: string[]
  coverage?: { provider: string; reporters: string[]; enabled: boolean }
}
