/** Whether one of the keys says the same, or the same with words more or less. */
export const offersAction = (keys: string[], wanted: string): boolean =>
  keys.some((key) => key.includes(wanted) || wanted.includes(key))
