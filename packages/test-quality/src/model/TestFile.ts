/** A test file as the suite runs it: which project, under which environment. */
export type TestFile = {
  file: string
  project: string
  /** `browser` for a project in vitest's browser mode. */
  environment: string
  /** The project a browser instance belongs to, in browser mode only. */
  browserParent?: string
  /** The project's setup files, as vitest resolved them: each runs before every file. */
  setupFiles?: string[]
  coverage?: { provider: string; reporters: string[]; enabled: boolean }
}
