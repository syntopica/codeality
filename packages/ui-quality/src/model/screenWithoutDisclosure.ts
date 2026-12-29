/**
 * A screen label without the state `screenLabel` appends to it for an opened
 * disclosure or for ticked rows.
 */
export const screenWithoutDisclosure = (label: string): string =>
  label.replace(/ (?:disclosure .*|ticked \d+ rows?)$/su, '')
