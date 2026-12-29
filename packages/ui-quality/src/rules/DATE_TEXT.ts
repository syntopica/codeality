/**
 * A numeric date such as 2026-10-07, 07/10/2026, 7.10.2026 or 07.10.26: one
 * separator used twice, the year at one end and a month of 1 to 12 beside a day
 * of 1 to 31. With a two-digit year, a dotted date needs two digits in every
 * part, so a version such as 1.0.2 is not one.
 */
export const DATE_TEXT =
  /^(?:\d{4}([-/.])(?:0?[1-9]|1[0-2])\1(?:0?[1-9]|[12]\d|3[01])|(?=(?:0?[1-9]|1[0-2])\D|\d+\D(?:0?[1-9]|1[0-2])\D)(?!(?:\d\.\d+|\d+\.\d)\.\d\d$)(?:0?[1-9]|[12]\d|3[01])([-/.])(?:0?[1-9]|[12]\d|3[01])\2(?:\d\d){1,2}|\d\d([-.])(?:0[1-9]|1[0-2])\3(?:0[1-9]|[12]\d|3[01]))$/
