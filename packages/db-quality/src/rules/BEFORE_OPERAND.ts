/** What stands before an operand of an expression. After anything else a name is an alias or part of a type. */
export const BEFORE_OPERAND =
  /(?:[-=<>!~+*/%^|&#@?(,[]|\b(?:select|distinct|and|or|not|case|when|then|else|from|between|like|ilike|in|to)) ?$/
