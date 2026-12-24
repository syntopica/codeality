import type { RunningPlan } from '@/model/RunningPlan.js'

/** The line that says what is about to run and why; `scope` names what was compared. */
export const affectedHeadline = (plan: RunningPlan, scope: string): string =>
  plan.kind === 'full'
    ? `affected: whole suite, because ${plan.reason}\n`
    : `affected: tests related to ${String(plan.sources.length)} changed file(s) ${scope}\n`
