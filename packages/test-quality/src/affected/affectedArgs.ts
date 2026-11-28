import type { RunningPlan } from '@/model/RunningPlan.js'

/** The vitest argument vector for a plan that runs something. */
export const affectedArgs = (
  plan: RunningPlan,
  passthrough: string[],
): string[] =>
  plan.kind === 'full'
    ? ['run', ...passthrough]
    : ['related', '--run', '--passWithNoTests', ...plan.sources, ...passthrough]
