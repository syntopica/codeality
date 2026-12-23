import { floatingPropertyEvidence } from '@/inventory/floatingPropertyEvidence.js'
import type { Finding } from '@/model/Finding.js'
import type { TestFile } from '@/model/TestFile.js'

/**
 * An asynchronous `fc.assert` that is neither awaited nor returned. The test
 * function ends first, so it passes whatever the property finds.
 */
export const floatingProperties = (
  files: TestFile[],
  readText: (path: string) => string | undefined,
): Finding[] => {
  const paths = [...new Set(files.map(({ file }) => file))]
  const evidence = paths.flatMap((path) =>
    floatingPropertyEvidence(path, readText(path) ?? ''),
  )
  if (evidence.length === 0) return []
  return [
    {
      rule: 'floating-property',
      severity: 'error',
      message: `${String(evidence.length)} asynchronous fc.assert calls are neither awaited nor returned, so their tests pass before the property runs`,
      evidence: evidence.toSorted(),
    },
  ]
}
