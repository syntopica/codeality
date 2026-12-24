import { isPlainObject } from './isPlainObject.mjs'

/**
 * A lefthook config, or any table inside one, with another laid over it, the
 * way lefthook does it: tables merge key by key, a named job in `jobs`
 * changes the job of that name, an unnamed one is added at the end, and any
 * other value is replaced.
 */
export function mergeLefthookConfig(base, over) {
  const merged = { ...base }
  for (const [key, value] of Object.entries(over)) {
    const old = merged[key]
    if (key === 'jobs' && Array.isArray(old) && Array.isArray(value)) {
      const jobs = [...old]
      for (const job of value) {
        const at = job?.name
          ? jobs.findIndex((candidate) => candidate?.name === job.name)
          : -1
        if (at === -1) jobs.push(job)
        else jobs[at] = mergeLefthookConfig(jobs[at], job)
      }
      merged[key] = jobs
    } else if (isPlainObject(old) && isPlainObject(value)) {
      merged[key] = mergeLefthookConfig(old, value)
    } else {
      merged[key] = value
    }
  }
  return merged
}
