/** The PL/pgSQL words that open a construct whose statements may run never or many times. */
export const BRANCH_KEYWORDS: ReadonlySet<string> = new Set([
  'if',
  'case',
  'for',
  'foreach',
  'while',
  'loop',
])
