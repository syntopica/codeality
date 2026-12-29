/** What an element is called; part of `ElementBox`. */
export type ElementNames = {
  /** The `aria-label`, trimmed, first 80 characters; empty when absent. */
  label: string
  /** For a tappable, its name as a screen reader says it, first 80 characters; absent otherwise and in older snapshots. */
  accessibleName?: string
  /** The placeholder or `aria-label` opens with a search or filter word; absent in older snapshots. */
  searchHint?: boolean
}
