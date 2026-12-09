import { expect, it } from 'vitest'

import type { TestFile } from '@/model/TestFile.js'
import { hookCoverageHtml } from '@/observations/hookCoverageHtml.js'

it('honours project selection, explicit reporters and disabled coverage', () => {
  const files: TestFile[] = ['dom', 'node'].map((project) => ({
    file: 'a',
    project,
    environment: project,
    coverage: { enabled: false, provider: 'v8', reporters: ['html'] },
  }))
  const run = (command: string) =>
    hookCoverageHtml(files, [
      { hook: 'pre-push', reached: [], scripts: {}, commands: [command] },
    ])
  expect(run('vitest run --coverage --project=node')[0]?.evidence).toHaveLength(
    1,
  )
  expect(run('vitest run --coverage --coverage.reporter=text')).toEqual([])
  expect(run('vitest run --coverage.enabled=false')).toEqual([])
  expect(run('vitest run')).toEqual([])
})
