import { existsSync } from 'node:fs'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'

import { runBin } from './runBin'

let project: string

beforeEach(async () => {
  project = await mkdtemp(join(tmpdir(), 'env-init-'))
  await writeFile(
    join(project, '.env.example'),
    'API_URL=https://example.com\n',
  )
})

afterEach(async () => {
  await rm(project, { recursive: true, force: true })
})

it.each([
  [{ CI: 'true' }, false],
  [{ CI: '1' }, false],
  [{ NODE_ENV: 'production' }, false],
  [{ CI: 'false' }, true],
  [{}, true],
])('with %j, creates .env: %s', (variables, created) => {
  runBin('baseline-env-init', project, [], {
    CI: '',
    NODE_ENV: '',
    ...variables,
  })

  expect(existsSync(join(project, '.env'))).toBe(created)
})
