import { BLOCK_COMMENT } from '@/perf/BLOCK_COMMENT.js'

/**
 * What may stand before the keyword of a statement: spaces, comments and
 * opening parentheses, for `~*` and `regexp_replace` on the raw text, since a
 * line comment ends at its newline. A comment it cannot read to its end does
 * not match, so its words are never taken for the keyword.
 */
export const STATEMENT_LEAD = String.raw`^(\s|--[^\n\r]*[\n\r]|${BLOCK_COMMENT}|\()*`
