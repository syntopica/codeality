/** The schemas unqualified names resolve to: the session's, and those of a `set local` until its transaction ends. */
export type SearchPath = { session: string[]; local?: string[] }
