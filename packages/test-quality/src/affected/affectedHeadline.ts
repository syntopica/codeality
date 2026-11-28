import type { RunningPlan } from '@/model/RunningPlan.js'

/** The line that says what is about to run and why. */
export const affectedHeadline = (plan: RunningPlan, base: string): string =>
  plan.kind === 'full'
    ? `affected: whole suite, because ${plan.reason}\n`
    : `affected: tests related to ${String(plan.sources.length)} changed file(s) since ${base}\n`
