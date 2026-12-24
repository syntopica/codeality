import type { TableIndexes } from '@/rules/TableIndexes.js'

/** What a PostgREST rule sees beyond the chain itself: the indexes of every table the migrations create. */
export type RuleContext = { knowledge: TableIndexes }
