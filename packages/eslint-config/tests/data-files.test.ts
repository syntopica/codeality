import { describe, expect, it } from 'vitest'

import { createAccessibilityConfig } from '../src/accessibility'
import { createAstroConfig } from '../src/astro'
import { createBaseConfig } from '../src/base'
import { createCodeQualityConfig } from '../src/code-quality'
import { createDataFilesConfig } from '../src/data-files'
import { createNextjsConfig } from '../src/nextjs'
import { createViteReactConfig } from '../src/vite-react'
import { createViteVueConfig } from '../src/vite-vue'
import { lintProject } from './lintProject'

const STACKS = {
  next: () => [
    ...createNextjsConfig({ reactVersion: '19.0' }),
    ...createAccessibilityConfig(),
  ],
  'vite-react': () => [
    ...createViteReactConfig({ reactVersion: '19.0' }),
    ...createAccessibilityConfig(),
  ],
  'vite-vue': (tsconfigRootDir: string) =>
    createViteVueConfig({ tsconfigRootDir }),
  astro: (tsconfigRootDir: string) => createAstroConfig({ tsconfigRootDir }),
}

const FILES = {
  'README.md': '# Title\n\nSome text.\n',
  'package.json': '{ "name": "app" }\n',
  'compose.yml': 'name: app\n',
  'i18n/helpers/en.json': '{ "title": "Title" }\n',
}

describe('data-files preset', () => {
  it.each(Object.entries(STACKS))(
    'composes with the %s stack',
    async (_name, createStack) => {
      const results = await lintProject(
        (root) => [
          ...createBaseConfig({ tsconfigRootDir: root }),
          ...createStack(root),
          ...createCodeQualityConfig(),
          ...createDataFilesConfig(),
        ],
        FILES,
      )

      expect(results).toEqual({
        'README.md': [],
        'package.json': [],
        'compose.yml': [],
        'i18n/helpers/en.json': [],
      })
    },
  )

  it('still reports what is wrong in a data file', async () => {
    const results = await lintProject(
      (root) => [
        ...createBaseConfig({ tsconfigRootDir: root }),
        ...createNextjsConfig({ reactVersion: '19.0' }),
        ...createDataFilesConfig(),
      ],
      { 'README.md': '# Title\n\n### Skipped a level\n' },
    )

    expect(results).toEqual({ 'README.md': ['markdown/heading-increment'] })
  })
})
