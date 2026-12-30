/** Text as two readings of one page can be matched: no spaces, one form. */
export const comparableText = (text: string): string =>
  text.normalize('NFKC').replace(/\s/g, '')
