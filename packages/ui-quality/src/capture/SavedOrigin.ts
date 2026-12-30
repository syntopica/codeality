/** An origin of a saved session, with what Playwright's types leave out. */
export type SavedOrigin = {
  origin: string
  indexedDB?: { name: string }[]
}
