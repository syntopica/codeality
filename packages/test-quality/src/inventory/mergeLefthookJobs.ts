import { isPlainObject } from '@/inventory/isPlainObject.js'

/** A named job changes the job of that name; an unnamed one is added at the end. */
export const mergeLefthookJobs = (
  base: unknown[],
  over: unknown[],
  merge: (
    old: Record<string, unknown>,
    next: Record<string, unknown>,
  ) => Record<string, unknown>,
): unknown[] => {
  const jobs = [...base]
  for (const job of over) {
    const at =
      isPlainObject(job) && job['name']
        ? jobs.findIndex(
            (old) => isPlainObject(old) && old['name'] === job['name'],
          )
        : -1
    const old = jobs[at]
    if (isPlainObject(old) && isPlainObject(job)) jobs[at] = merge(old, job)
    else jobs.push(job)
  }
  return jobs
}
