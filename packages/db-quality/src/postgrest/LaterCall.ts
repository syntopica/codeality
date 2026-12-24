import type { PostgrestCall } from '@/postgrest/PostgrestCall.js'

/**
 * A call a later statement makes on the variable of a chain. `branches` are the
 * conditional parts it runs in and the chain does not; `certain` is false when
 * the variable may hold another query by then.
 */
export type LaterCall = PostgrestCall & {
  branches: number[]
  certain: boolean
}
