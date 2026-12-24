/** `text` between the given SQL quotes, the ones inside doubled. */
export const quotedSql = (text: string, quote: '"' | "'"): string =>
  `${quote}${text.replaceAll(quote, quote + quote)}${quote}`
