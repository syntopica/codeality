import type { SourceTarget } from '@/adapters/sqlite/SourceTarget.js'

/** One thing a scanned name may stand for; candidates of one `scope` are written in the same FROM or in arms of the same UNION. */
export type ScanCandidate = { target: SourceTarget; scope: string }
