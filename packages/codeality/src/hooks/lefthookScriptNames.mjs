import { isNeverRun } from './isNeverRun.mjs'

/**
 * The script files a lefthook hook runs: its `scripts:` entries and each job
 * with `script`, nested groups included, leaving out what lefthook never runs.
 */
export function lefthookScriptNames(body) {
  if (!body || isNeverRun(body)) return []
  const inJobs = (jobs) =>
    Array.isArray(jobs)
      ? jobs
          .filter((job) => !isNeverRun(job))
          .flatMap((job) => [
            ...(typeof job?.script === 'string' ? [job.script] : []),
            ...inJobs(job?.group?.jobs),
          ])
      : []
  return [
    ...Object.entries(body.scripts ?? {})
      .filter(([, script]) => !isNeverRun(script))
      .map(([name]) => name),
    ...inJobs(body.jobs),
  ]
}
