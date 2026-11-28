/** What `affected` decided to run for a set of changed files. */
export type AffectedPlan =
  | { kind: 'none'; ignored: string[] }
  | { kind: 'full'; reason: string }
  | { kind: 'related'; sources: string[]; ignored: string[] }
