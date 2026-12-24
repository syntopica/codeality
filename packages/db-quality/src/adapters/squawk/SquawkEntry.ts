/** One violation of squawk's JSON report; `line` counts from 0. */
export type SquawkEntry = {
  file: string
  line: number
  level: 'Warning' | 'Error'
  message: string
  rule_name: string
}
