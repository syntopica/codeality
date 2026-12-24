import type { RequestTiming } from '@/model/RequestTiming.js'

/** A request to `path` on a local app: a GET that names no server action, unless told otherwise. */
export const requestTiming = (
  timing: Partial<RequestTiming> & { path: string; durationMs: number },
): RequestTiming => ({
  method: 'GET',
  url: `http://localhost:3100${timing.path}`,
  action: null,
  ...timing,
})
