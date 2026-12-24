export type PlanNode = {
  'Node Type': string
  'Relation Name'?: string
  'Plan Rows': number
  'Actual Rows': number
  'Actual Loops': number
  'Join Type'?: string
  'Inner Unique'?: boolean
  'Parent Relationship'?: string
  Strategy?: string
  'Rows Removed by Filter'?: number
  Plans?: PlanNode[]
}
