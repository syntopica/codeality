import { describe, expect, it } from 'vitest'

import { createBaseConfig } from '../src/base'
import { createNextjsConfig } from '../src/nextjs'
import { lintProject } from './lintProject'

const FOLDERS = ['formatters', 'validators', 'mappers', 'selectors']

const source =
  "import { value } from '../components/b'\n\nexport const copy = value\n"

describe('frontend boundaries', () => {
  it('judges an import from a kind folder into a feature', async () => {
    const results = await lintProject(
      (tsconfigRootDir) => [
        ...createBaseConfig({ tsconfigRootDir }),
        ...createNextjsConfig({ tsconfigRootDir, reactVersion: '19.0.0' }),
        // The plugin matches elements from the process directory unless told.
        { settings: { 'boundaries/root-path': tsconfigRootDir } },
      ],
      {
        'src/components/b.ts': 'export const value = 1\n',
        ...Object.fromEntries(FOLDERS.map((f) => [`src/${f}/x.ts`, source])),
      },
    )

    for (const folder of FOLDERS) {
      expect(results[`src/${folder}/x.ts`], folder).toContain(
        'boundaries/dependencies',
      )
    }
  }, 60_000)
})
