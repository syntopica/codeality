import type { PlanScan } from '@/adapters/sqlite/PlanScan.js'

/** A plan scan with the tables it reads; `unresolved` when it may read a real table that cannot be named. */
export type ResolvedScan = PlanScan & { tables: string[]; unresolved: boolean }
