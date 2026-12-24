/** One check of a Soda scan; `outcome` is null when Soda could not evaluate it. */
export type SodaCheckResult = {
  name: string
  outcome: string | null
  table?: string
  column?: string
}
