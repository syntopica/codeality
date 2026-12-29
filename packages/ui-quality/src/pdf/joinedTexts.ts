import type { PdfText } from '@/pdf/PdfText.js'

/**
 * Joins the runs a generator wrote one after another on a line, so a phrase is
 * read once. Runs that overlap stay apart: that is what is being looked for.
 */
export const joinedTexts = (runs: PdfText[]): PdfText[] => {
  const joined: PdfText[] = []
  for (const run of runs.toSorted(
    (a, b) => b.baseline - a.baseline || a.left - b.left,
  )) {
    const last = joined.at(-1)
    const gap = last ? run.left - last.right : Number.NaN
    if (
      last &&
      Math.abs(last.baseline - run.baseline) < 0.5 &&
      gap > -1 &&
      gap < run.size * 0.6
    ) {
      last.text += gap > run.size * 0.15 ? ` ${run.text}` : run.text
      last.right = run.right
    } else joined.push({ ...run })
  }
  return joined.map((run) => ({ ...run, text: run.text.trim() }))
}
