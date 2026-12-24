import type { TestFile } from '@/model/TestFile.js'

/** The candidates that run in node, and only in node, in the given inventory. */
export const nodeVerifiable = (
  candidates: string[],
  underNode: TestFile[],
): string[] =>
  candidates.filter((candidate) => {
    const runs = underNode.filter(({ file }) => file === candidate)
    return (
      runs.length > 0 && runs.every(({ environment }) => environment === 'node')
    )
  })
