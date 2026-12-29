/**
 * Whether one of the phone keys says the same, or the same with words more or
 * less. A shorter one stands for a longer label only when the desktop does not
 * offer the shorter name too: there "Delete" is not "Delete account".
 */
export const offersAction = (
  keys: string[],
  wanted: string,
  desktop: string[],
): boolean =>
  keys.some(
    (key) =>
      key.includes(wanted) || (wanted.includes(key) && !desktop.includes(key)),
  )
