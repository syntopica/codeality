import type { BehaviourFailure } from '@/model/BehaviourFailure.js'
import type { FailurePlace } from '@/model/FailurePlace.js'

/** What breaking the screen on purpose showed. */
export type DisruptedReading = {
  behaviour: BehaviourFailure[]
  /** Where the failure of the first form was told; absent when not read. */
  failurePlace?: FailurePlace
}
