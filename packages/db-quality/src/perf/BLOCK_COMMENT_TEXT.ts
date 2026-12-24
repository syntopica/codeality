/** One character inside a block comment that neither opens nor closes one. */
export const BLOCK_COMMENT_TEXT = String.raw`[^*/]|\*(?!/)|/(?!\*)`
