import { expect, it } from 'vitest'

import { createTailwindConfig } from '../src/tailwind'
import { lintProject } from './lintProject'

it('leaves HTML pages to the parsers that read them', async () => {
  const results = await lintProject(
    () => createTailwindConfig({ cssConfigPath: './src/styles.css' }),
    { 'index.html': '<!doctype html>\n<title>App</title>\n' },
  )
  expect(results).toEqual({ 'index.html': null })
})
