/**
 * `codeality-test.json` at the project root. `widen` lists project-relative
 * globs whose change runs the whole suite (SQL, migrations, fixtures read from
 * disk); each `map` entry hands `to` to `vitest related` whenever a changed
 * file matches `when`, for dependencies no import expresses (a test that
 * discovers routes with a glob, a CLI run as a subprocess).
 */
export type AffectedConfig = {
  ignore?: string[]
  widen: string[]
  map: { when: string; to: string[] }[]
}
