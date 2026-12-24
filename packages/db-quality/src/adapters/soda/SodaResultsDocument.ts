import type { SodaCheckResult } from '@/adapters/soda/SodaCheckResult.js'
import type { SodaLog } from '@/adapters/soda/SodaLog.js'

export type SodaResultsDocument = {
  checks: SodaCheckResult[]
  hasErrors?: boolean
  logs?: SodaLog[]
}
