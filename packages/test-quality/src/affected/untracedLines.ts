import { relative } from 'node:path'

import type { AffectedPlan } from '@/model/AffectedPlan.js'

/** The lines that name the changed files no test was selected for. */
export const untracedLines = (plan: AffectedPlan, root: string): string => {
  if (plan.kind === 'full') return ''
  const line = (label: string, paths: string[]): string =>
    paths.length === 0
      ? ''
      : `${label}: ${paths.map((path) => relative(root, path)).join(', ')}\n`
  return (
    line('not traced by the module graph', plan.ignored) +
    line(
      'deleted outside the project, so a test that still imports it is not selected',
      plan.removed ?? [],
    )
  )
}
