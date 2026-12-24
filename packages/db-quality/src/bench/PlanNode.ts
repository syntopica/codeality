export type PlanNode = {
  'Node Type': string
  'Relation Name'?: string
  'Plan Rows': number
  'Actual Rows': number
  'Actual Loops': number
  'Join Type'?: string
  'Inner Unique'?: boolean
  'Parent Relationship'?: string
  'Subplan Name'?: string
  'Parallel Aware'?: boolean
  Strategy?: string
  Filter?: string
  'Rows Removed by Filter'?: number
  Plans?: PlanNode[]
}
