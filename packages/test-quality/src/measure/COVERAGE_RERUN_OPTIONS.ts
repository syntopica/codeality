/**
 * The vitest options a coverage rerun sets, each with the next argument it
 * takes as its value. The two switches also stand alone, and then the next
 * argument is a test file filter, so only what reads as a value belongs to them.
 */
export const COVERAGE_RERUN_OPTIONS = new Map([
  ['coverage.enabled', /^(?:true|false)$/],
  ['coverage.reportsDirectory', /^[^-]/],
  ['coverage.thresholds.autoUpdate', /^(?:true|false|\d+)$/],
])
