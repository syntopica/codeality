import { isNeverRun } from './isNeverRun.mjs'

/**
 * Whether a lefthook hook hands work to a script file: a `scripts:` entry, or
 * a job with `script`, nested groups included. What that file runs is not read.
 */
export function runsLefthookScript(body) {
  if (!body || isNeverRun(body)) return false
  const inJobs = (jobs) =>
    Array.isArray(jobs) &&
    jobs.some(
      (job) =>
        !isNeverRun(job) && (job?.script != null || inJobs(job?.group?.jobs)),
    )
  return (
    Object.values(body.scripts ?? {}).some((script) => !isNeverRun(script)) ||
    inJobs(body.jobs)
  )
}
