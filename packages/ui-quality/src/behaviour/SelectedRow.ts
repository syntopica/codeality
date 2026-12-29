/** A ticked row: the values that could identify it, by where each was read, and its words. */
export type SelectedRow = { keys: Record<string, string>; texts: string[] }
