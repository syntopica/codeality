import type { RequestTiming } from '@/model/RequestTiming.js'

export type UnansweredRequests = {
  /** The screen is measured now: no later request or failure counts. */
  measured: () => void
  /** Stops listening and returns what never answered. */
  stop: () => RequestTiming[]
}
