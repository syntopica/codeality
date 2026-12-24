import type { SodaCheckResult } from '@/adapters/soda/SodaCheckResult.js'

export type SodaResultsDocument = {
  checks: SodaCheckResult[]
  hasErrors?: boolean
}
