import type { Observation } from '@/model/Observation.js'
import type { TestFile } from '@/model/TestFile.js'

export const coverageReporters = (files: TestFile[]): Observation[] => {
  const evidence = [
    ...new Set(
      files.flatMap((file) =>
        file.coverage
          ? [
              `${file.project || '(root)'}: ${file.coverage.provider}; reporters: ${file.coverage.reporters.join(', ')}`,
            ]
          : [],
      ),
    ),
  ]
  return evidence.length === 0
    ? []
    : [
        {
          name: 'coverage-config',
          message:
            'resolved coverage provider and configured reporters per Vitest project',
          evidence,
        },
      ]
}
