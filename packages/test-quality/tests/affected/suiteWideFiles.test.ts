import { describe, expect, it } from 'vitest'

import { suiteWideFiles } from '@/affected/suite/suiteWideFiles.js'
import { commandIoFor } from '@tests/commands/commandIoFor.js'

const ROOT = '/repo/apps/web'
const LINKED = '/repo/node_modules/@acme/config'

const VITEST_4: Record<string, string> = {
  '/repo/node_modules/vitest/package.json': '{"version":"4.1.12"}',
  '/repo/package.json': '{}',
  [`${ROOT}/package.json`]: '{}',
}

const suiteWide = (files: Record<string, string>, changed: string[]) => {
  const io = commandIoFor({ ...VITEST_4, ...files }, [], [])
  io.realPath = (path) => path.replace(LINKED, '/repo/packages/config')
  return [...suiteWideFiles(changed, io, ROOT)]
}

/** The changed files that count when every file of the project changed. */
const widening = (files: Record<string, string>) => {
  const inProject = Object.fromEntries(
    Object.entries(files).map(([path, text]) => [`${ROOT}/${path}`, text]),
  )
  return suiteWide(inProject, Object.keys(inProject)).map((path) =>
    path.slice(ROOT.length + 1),
  )
}

describe('suiteWideFiles', () => {
  it('follows the config, the global setup and the setup, not the setup file or its tests', () => {
    expect(
      widening({
        'vitest.config.ts': `import type { X } from './src/types'
import { base } from './vitest.shared.js'
export default { test: { ...base, setupFiles: ['./test/setup.ts'], globalSetup: './test/global.ts' } }`,
        'vitest.shared.ts': "export * from './vitest.base'",
        'vitest.base.ts': 'export const base = {}',
        'test/setup.ts': "import '@/matchers'\nimport './a.test'",
        'src/matchers.ts': 'export {}',
        'test/a.test.ts': 'export {}',
        'test/global.ts':
          "export default async () => { await import('./helpers') }",
        'test/helpers/index.ts': "import './global-cycle'",
        'test/helpers/global-cycle.ts': "import '../global'",
        'src/types.ts': 'export type X = 1',
        'src/app.ts': 'export {}',
      }),
    ).toEqual([
      'vitest.config.ts',
      'vitest.shared.ts',
      'vitest.base.ts',
      'src/matchers.ts',
      'test/global.ts',
      'test/helpers/index.ts',
      'test/helpers/global-cycle.ts',
    ])
  })

  it.each([
    ['a variable', "const files = ['test/global.ts']", 'files'],
    ['a template', '', '`${import.meta.dirname}/test/global.ts`'],
    ['a resolve call', '', "resolve(root, 'test', 'global.ts')"],
    [
      'a file URL',
      '',
      "fileURLToPath(new URL('./test/global.ts', import.meta.url))",
    ],
    ['a variable that names itself', 'let own = own', "[own, 'test/global']"],
  ])('reads a global setup written as %s', (_form, before, value) => {
    expect(
      widening({
        'vite.config.mts': `${before}\nexport default { test: { 'globalSetup': ${value} } }`,
        'test/global.ts': 'export {}',
      }),
    ).toContain('test/global.ts')
  })

  it('reads the config of a nested package and the one it extends', () => {
    expect(
      widening({
        'packages/a/vitest.config.ts':
          "export default { extends: './preset.ts' }",
        'packages/a/preset.ts':
          "export default { test: { globalSetup: './global.ts' } }",
        'packages/a/global.ts': 'export {}',
      }),
    ).toHaveLength(3)
  })

  it('counts a sibling package only where the config uses it', () => {
    const core = '/repo/packages/core/src/__mocks__/x.ts'
    const files = {
      [`${ROOT}/vitest.config.ts`]:
        "import '@acme/config/node'\nimport 'vitest/config'\nimport 'path'",
      [`${ROOT}/src/config.ts`]: 'export {}',
      [`${ROOT}/path.ts`]: 'export {}',
      [`${LINKED}/package.json`]:
        '{"exports":{"./*":{"types":"./x.d.ts","import":["./src/*.ts"]}}}',
      '/repo/packages/config/src/node.ts': 'export {}',
      '/repo/packages/config/src/other.ts': 'export {}',
      [core]: 'export {}',
    }
    expect(suiteWide(files, Object.keys(files))).toEqual([
      `${ROOT}/vitest.config.ts`,
      '/repo/packages/config/src/node.ts',
    ])
  })

  it('counts __mocks__ files under the root', () => {
    expect(
      widening({
        '__mocks__/axios.ts': 'export {}',
        'src/__mocks__/db.ts': 'export {}',
        'src/__mocks__/db.test.ts': 'export {}',
        'src/db.ts': 'export {}',
      }),
    ).toEqual(['__mocks__/axios.ts', 'src/__mocks__/db.ts'])
  })

  it.each(['5.1.0', '6.0.0-beta.1'])('leaves it to vitest %s', (version) => {
    const mock = `${ROOT}/__mocks__/axios.ts`
    const manifest = JSON.stringify({ version })
    expect(
      suiteWide({ '/repo/node_modules/vitest/package.json': manifest }, [mock]),
    ).toEqual([])
  })

  it('survives a config, a manifest and an import it cannot read', () => {
    const files = {
      [`${ROOT}/vitest.config.ts`]: 'export default {{{',
      [`${ROOT}/vite.config.ts`]: "import './gone'\nimport 'broken'",
      [`${ROOT}/node_modules/broken/package.json`]: '{',
    }
    expect(suiteWide(files, [`${ROOT}/src/a.ts`])).toEqual([])
    const io = commandIoFor(VITEST_4, [], [])
    const read = io.readText
    io.readText = (path) => {
      if (path.endsWith('config.ts')) throw new Error('EISDIR')
      return read(path)
    }
    expect(suiteWideFiles([`${ROOT}/src/a.ts`], io, ROOT).size).toBe(0)
  })
})
