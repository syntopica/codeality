import type { StageFindings } from '@/gate/StageFindings.js'
import type { Finding } from '@/model/Finding.js'

/** What one stage run produced: findings (possibly none), the same with notices of what it left out, a flat "not applicable", or a named reason it skipped measuring anything. */
export type StageOutcome =
  Finding[] | StageFindings | 'not-applicable' | { skipped: string }
