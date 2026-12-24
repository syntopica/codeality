import type { RequestTiming } from '@/model/RequestTiming.js'

/** Data requests gathered from one page until `stop` is called. */
export type RequestRecorder = {
  requests: RequestTiming[]
  /** From now on only the requests already open count: new ones answer an interaction. */
  ignoreNew: () => void
  stop: () => void
}
