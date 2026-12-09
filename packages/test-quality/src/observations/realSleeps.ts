import { sleepEvidence } from '@/inventory/sleepEvidence.js'
import type { Observation } from '@/model/Observation.js'
import type { TestFile } from '@/model/TestFile.js'

export const realSleeps = (
  files: TestFile[],
  read: (path: string) => string | undefined,
): Observation[] => {
  const evidence = [...new Set(files.map(({ file }) => file))].flatMap((file) =>
    sleepEvidence(file, read(file) ?? ''),
  )
  return evidence.length === 0
    ? []
    : [
        {
          name: 'real-sleep-candidates',
          message:
            'literal delays above 1000 ms in tests with no local fake-timer setup',
          evidence,
        },
      ]
}
