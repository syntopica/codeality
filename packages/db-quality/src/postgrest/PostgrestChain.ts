import type { LaterCall } from '@/postgrest/LaterCall.js'
import type { PostgrestCall } from '@/postgrest/PostgrestCall.js'

/** One query chain; `laterCalls` are made on the variable it is assigned to, `schema` is `?` when it is not a literal. */
export type PostgrestChain = {
  path: string
  line: number
  root: 'from' | 'rpc'
  schema: string
  target: string
  calls: PostgrestCall[]
  laterCalls: LaterCall[]
  inLoop: boolean
  text: string
}
