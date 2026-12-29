/** The hold on a screen's writes while its rows are ticked. */
export type WriteBlock = {
  start: () => Promise<void>
  /** Whether the page sent a write over HTTP since the hold started. */
  wrote: () => boolean
  /** Leaves the page and only then lifts the hold. */
  release: () => Promise<void>
}
