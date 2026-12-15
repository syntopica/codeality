/**
 * The `run` strings of a lefthook `jobs` list in order, descending into each
 * job's `group.jobs` at any depth.
 */
export function flattenLefthookJobs(jobs) {
  if (!Array.isArray(jobs)) return []
  return jobs.flatMap((job) => [
    ...(typeof job?.run === 'string' ? [job.run] : []),
    ...flattenLefthookJobs(job?.group?.jobs),
  ])
}
