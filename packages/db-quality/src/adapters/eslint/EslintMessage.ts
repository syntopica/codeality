export type EslintMessage = {
  ruleId: string | null
  message: string
  line?: number
  column?: number
  endLine?: number
  endColumn?: number
  fatal?: boolean
}
