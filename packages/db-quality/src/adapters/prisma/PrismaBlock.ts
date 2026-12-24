/** One `model`, `type` or `view` block of a schema: its text without comments, and its first and last line. */
export type PrismaBlock = { text: string; startLine: number; endLine: number }
