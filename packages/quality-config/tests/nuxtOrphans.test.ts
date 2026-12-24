import { cruise } from 'dependency-cruiser'
import { rmSync } from 'node:fs'
import { afterEach, expect, it } from 'vitest'

import { createDepCruiserConfig } from '../src/dependency-cruiser'
import { createCruiseFixture } from './createCruiseFixture'

const LOADED_BY_NUXT = [
  'app/middleware/auth.ts',
  'app/plugins/x.ts',
  'app/composables/useX.ts',
  'app/utils/x.ts',
  'app/layouts/default.vue',
  'app/error.vue',
  'server/api/users.ts',
  'server/routes/health.ts',
  'shared/utils/x.ts',
]
const UNUSED = ['app/lib/unused.ts', 'server/unused.ts']

const cwd = process.cwd()
let root = ''
afterEach(() => {
  process.chdir(cwd)
  rmSync(root, { recursive: true, force: true })
})

const orphans = async (manifest: object) => {
  root = createCruiseFixture({
    'package.json': JSON.stringify(manifest),
    ...Object.fromEntries(
      [...LOADED_BY_NUXT, ...UNUSED].map((file) => [
        file,
        file.endsWith('.vue') ? '<template><p /></template>' : 'export {}',
      ]),
    ),
  })
  process.chdir(root)
  const config = createDepCruiserConfig()
  const { output } = await cruise(['app', 'server', 'shared'], {
    ruleSet: { forbidden: config.forbidden },
    enhancedResolveOptions: config.options?.enhancedResolveOptions,
    validate: true,
  })
  const { summary } = output as {
    summary: { violations: { rule: { name: string }; from: string }[] }
  }
  return summary.violations
    .filter(({ rule }) => rule.name === 'no-orphans')
    .map(({ from }) => from)
    .toSorted()
}

it('reports only what Nuxt does not load by itself', async () => {
  expect(await orphans({ dependencies: { nuxt: '^4.0.0' } })).toEqual(UNUSED)
})

it('exempts none of those folders in a project without Nuxt', async () => {
  const found = await orphans({})
  expect(found).toContain('app/utils/x.ts')
  expect(found).toContain('server/api/users.ts')
})
