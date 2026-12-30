/** Watches one page while something is done with it. */
export type HangWatch = {
  /** Whether the page stopped answering at some point. */
  hung: () => boolean
  /** Ends the watch, once a page being left has been left. */
  stop: () => Promise<void>
}
