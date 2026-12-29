/** A screen label without the disclosure `screenLabel` appends to it. */
export const screenWithoutDisclosure = (label: string): string =>
  label.replace(/ disclosure .*$/su, '')
