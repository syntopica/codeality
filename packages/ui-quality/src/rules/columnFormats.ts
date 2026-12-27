/** The first text written in each format, for the texts `formatOf` recognises. */
export const columnFormats = (
  texts: string[],
  formatOf: (text: string) => string | null,
): Map<string, string> => {
  const samples = new Map<string, string>()
  for (const text of texts) {
    const format = formatOf(text)
    if (format && !samples.has(format)) samples.set(format, text)
  }
  return samples
}
