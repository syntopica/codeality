import { isNeverRun } from './isNeverRun.mjs'

/**
 * The `run` strings of a lefthook `jobs` list in order, descending into each
 * job's `group.jobs` at any depth, leaving out jobs lefthook never runs.
 */
export function flattenLefthookJobs(jobs) {
  if (!Array.isArray(jobs)) return []
  return jobs
    .filter((job) => !isNeverRun(job))
    .flatMap((job) => [
      ...(typeof job?.run === 'string' ? [job.run] : []),
      ...flattenLefthookJobs(job?.group?.jobs),
    ])
}
