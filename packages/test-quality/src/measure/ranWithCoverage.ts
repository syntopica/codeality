import { stripVTControlCharacters } from 'node:util'

/**
 * Whether the run collected coverage, whatever turned it on. vitest names the
 * provider at the start of every such run; the report itself reaches the
 * terminal only through a terminal reporter, not with `json` or `html` alone.
 */
export const ranWithCoverage = (stdout: string): boolean =>
  /^\s*Coverage enabled with |Coverage report from/m.test(
    stripVTControlCharacters(stdout),
  )
