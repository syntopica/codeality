import type { Linter } from 'eslint'
import { describe, expect, it } from 'vitest'

import { createBaseConfig } from '../src/base'
import { createNextjsConfig } from '../src/nextjs'
import { lintProject } from './lintProject'

const BOUNDARY = 'boundaries/dependencies'

// Loaded by URL because a package may not import a template: `deps:graph`
// guards the shipped code, and this test only reads the file.
const { default: architecture } = (await import(
  new URL(
    '../../../templates/nextjs-app/eslint.architecture.ts',
    import.meta.url,
  ).href
)) as { default: Linter.Config[] }

const source = (from: string): string =>
  `import { value } from '${from}'\n\nexport const copy = value\n`

const lint = async (files: Record<string, string>) =>
  lintProject(
    (tsconfigRootDir) => [
      ...createBaseConfig({ tsconfigRootDir }),
      ...createNextjsConfig({ tsconfigRootDir, reactVersion: '19.0.0' }),
      ...architecture,
      // The plugin matches elements from the process directory unless told.
      { settings: { 'boundaries/root-path': tsconfigRootDir } },
    ],
    {
      'src/services/s.ts': 'export const value = 1\n',
      'src/components/b.ts': 'export const value = 1\n',
      'src/hooks/h.ts': 'export const value = 1\n',
      'src/formatters/g.ts': 'export const value = 1\n',
      ...files,
    },
  )

const boundaryErrors = (reported: string[] | null | undefined) =>
  reported?.filter((rule) => rule === BOUNDARY)

describe('nextjs-app template architecture', () => {
  it('keeps the shared boundaries and adds the domain ones', async () => {
    const results = await lint({
      'src/components/a.ts': source('../services/s'),
      'src/formatters/f.ts': source('../components/b'),
      'src/mappers/m.ts': source('../hooks/h'),
    })

    for (const name of [
      'src/components/a.ts',
      'src/formatters/f.ts',
      'src/mappers/m.ts',
    ]) {
      expect(boundaryErrors(results[name]), name).toEqual([BOUNDARY])
    }
  }, 60_000)

  it('leaves the allowed directions alone', async () => {
    const results = await lint({
      'src/components/c.ts': source('../hooks/h'),
      'src/components/d.ts': source('../formatters/g'),
      'src/hooks/i.ts': source('../services/s'),
      'src/validators/v.ts': source('../formatters/g'),
    })

    for (const name of [
      'src/components/c.ts',
      'src/components/d.ts',
      'src/hooks/i.ts',
      'src/validators/v.ts',
    ]) {
      expect(boundaryErrors(results[name]), name).toEqual([])
    }
  }, 60_000)
})
