/**
 * What `affected` decided to run for a set of changed files. `removed` holds
 * the deleted modules of sibling packages: nothing traces their importers.
 */
export type AffectedPlan =
  | { kind: 'none'; ignored: string[]; removed?: string[] }
  | { kind: 'full'; reason: string }
  | {
      kind: 'related'
      sources: string[]
      ignored: string[]
      removed?: string[]
    }
