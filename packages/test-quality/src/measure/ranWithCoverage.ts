/** Whether the run printed a coverage report, whatever turned it on. */
export const ranWithCoverage = (stdout: string): boolean =>
  /Coverage report from/.test(stdout)
