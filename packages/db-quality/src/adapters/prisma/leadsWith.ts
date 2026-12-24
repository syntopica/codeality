/** True when the first columns of some index are exactly these, in any order. */
export const leadsWith = (index: string[], fields: string[]): boolean =>
  index.length >= fields.length &&
  fields.every((field) => index.slice(0, fields.length).includes(field))
