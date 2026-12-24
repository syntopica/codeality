import { COVERAGE_RERUN_OPTIONS } from '@/measure/COVERAGE_RERUN_OPTIONS.js'

/** Which option of a coverage rerun an argument gives, `--no-` form included. */
export const coverageOptionName = (arg: string): string | undefined => {
  const name = /^--(?:no-)?([^=]+)/.exec(arg)?.[1]
  return name !== undefined && COVERAGE_RERUN_OPTIONS.has(name)
    ? name
    : undefined
}
