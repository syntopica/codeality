/**
 * A text that is only an amount, with an optional sign and currency. Each run of
 * spaces belongs to one group, so a long blank text is rejected in linear time.
 */
export const AMOUNT_PATTERN =
  /^\s*(?:[-+\u2212]\s*)?(?:(?:\p{Sc}|[A-Z]{3})\s*)?[-+\u2212]?(?:\d{1,3}(?:[.,' \u00a0\u202f]\d{3})*|\d+)(?:[.,]\d{1,2})?\s*(?:(?:\p{Sc}|[A-Z]{3})\s*)?$/u
