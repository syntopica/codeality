/* eslint-disable security/detect-non-literal-fs-filename -- the document is a committed file */
import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'

import { createBaseConfig } from '../src/base'
import { createCodeQualityConfig } from '../src/code-quality'
import { lintProject } from './lintProject'
import { standardExamples } from './standardExamples'

const document = await readFile(
  new URL('../../../docs/standards/code-quality.md', import.meta.url),
  'utf8',
)

describe('the examples of the code quality standard', () => {
  it.each(standardExamples(document))(
    '$rule $verdict',
    async ({ rule, verdict, files }) => {
      const reports = await lintProject(
        (tsconfigRootDir) => [
          ...createBaseConfig({ tsconfigRootDir }),
          ...createCodeQualityConfig(),
        ],
        files,
      )
      // Only the structural rules and parse errors: the examples import
      // packages that the throwaway project does not install.
      const structural = Object.values(reports)
        .flat()
        .filter((report) =>
          /^(?:code-policy\/|Parsing error)/.test(String(report)),
        )
      if (verdict === 'Wrong') expect(structural).toContain(rule)
      else expect(structural).toEqual([])
    },
  )
})
