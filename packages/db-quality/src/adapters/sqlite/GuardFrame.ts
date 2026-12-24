/** What the text at one parenthesis depth is part of: a clause that filters rows or not, and the condition of a CASE. */
export type GuardFrame = { filters: boolean; inCase: boolean }
