import type { AffectedPlan } from '@/model/AffectedPlan.js'

/** A plan that runs vitest: the whole suite or the related tests. */
export type RunningPlan = Exclude<AffectedPlan, { kind: 'none' }>
