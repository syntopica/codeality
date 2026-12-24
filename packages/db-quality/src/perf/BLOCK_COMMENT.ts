import { BLOCK_COMMENT_TEXT } from '@/perf/BLOCK_COMMENT_TEXT.js'

/** A PostgreSQL pattern for a block comment. The server nests them; this reads one comment inside another, and nothing deeper matches. */
export const BLOCK_COMMENT = String.raw`/\*(${BLOCK_COMMENT_TEXT}|/\*(${BLOCK_COMMENT_TEXT})*\*/)*\*/`
