import { isPlainObject } from '@/inventory/isPlainObject.js'
import { mergeLefthookJobs } from '@/inventory/mergeLefthookJobs.js'

/** One lefthook table laid over another the way lefthook does it: tables merge key by key, `jobs` by name, any other value is replaced. */
export const mergeLefthookConfig = (
  base: Record<string, unknown>,
  over: Record<string, unknown>,
): Record<string, unknown> => {
  const merged = { ...base }
  for (const [key, value] of Object.entries(over)) {
    const old = merged[key]
    if (key === 'jobs' && Array.isArray(old) && Array.isArray(value))
      merged[key] = mergeLefthookJobs(old, value, mergeLefthookConfig)
    else if (isPlainObject(old) && isPlainObject(value))
      merged[key] = mergeLefthookConfig(old, value)
    else merged[key] = value
  }
  return merged
}
