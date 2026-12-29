/**
 * A UUID, or an opaque token of 20 or more characters: an identifier made for a
 * database, not for a person. Lower-case words joined by hyphens or
 * underscores, with a short number at most (`billing-worker-v2`), are a name.
 */
export const OPAQUE_ID =
  /^[0-9a-f]{8}-|^(?!(?:[a-z]+\d{0,2}|\d{1,4})(?:[-_](?:[a-z]+\d{0,2}|\d{1,4}))+$)[\w-]{20,}$/
