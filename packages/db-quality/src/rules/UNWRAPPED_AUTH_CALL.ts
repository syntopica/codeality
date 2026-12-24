/** `auth.uid()` or `auth.jwt()`, quoted as a dump writes it or not, outside `(select ...)`. */
export const UNWRAPPED_AUTH_CALL =
  /(?<!\( ?select "?)"?auth"?\."?(?:uid|jwt)"?\(\)/
