import type { FailurePlace } from '@/model/FailurePlace.js'

/** The line that told of a failure, and where it was shown. */
export type FailureMessage = { line: string; place: FailurePlace }
