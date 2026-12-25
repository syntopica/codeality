import { describe, expect, it } from 'vitest'

import { checkSlowTestReporter } from '../src/conformance/checkSlowTestReporter.mjs'
import { applyEdit } from '../src/install/applyEdit.mjs'

const deps = { '@syntopica/test-quality': '^0.10.0', vitest: '^5.1.2' }
const config = (text, name = 'vitest.config.ts') => ({
  name,
  path: `/repo/${name}`,
  text,
})
const check = (text) =>
  checkSlowTestReporter({ deps, testConfig: config(text) })
const fixed = (text) =>
  check(text)[0].fix.edits.reduce(
    (now, edit) => applyEdit(now, { type: 'insert-after', ...edit }).text,
    text,
  )

const PLAIN = `import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    globals: true,
  },
})
`

describe('checkSlowTestReporter', () => {
  it('adds the reporter after the ones Vitest picks, and then passes', () => {
    const after = fixed(PLAIN)
    expect(after)
      .toBe(`import { configDefaults, defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    reporters: [
      ...configDefaults.reporters,
      '@syntopica/test-quality/slow-tests',
    ],
    globals: true,
  },
})
`)
    expect(check(after)).toEqual([])
  })

  it('writes the quotes the config uses', () => {
    const after = fixed(PLAIN.replaceAll("'", '"'))
    expect(after).toContain('"@syntopica/test-quality/slow-tests",')
    expect(after).not.toContain("'")
  })

  it('edits the outermost test block, never a project', () => {
    const after = fixed(
      PLAIN.replace(
        '    globals: true,\n',
        "    projects: [\n      {\n        test: {\n          name: 'db',\n        },\n      },\n    ],\n",
      ).replace('{ defineConfig', '{ configDefaults, defineConfig'),
    )
    expect(after).toContain('  test: {\n    reporters: [')
    expect(after.match(/reporters: \[/g)).toHaveLength(1)
    expect(after.match(/configDefaults,/g)).toHaveLength(1)
  })

  it.each([
    ['its own reporters', PLAIN.replace('globals: true', "reporters: ['dot']")],
    ['no import by name', PLAIN.replace('vitest/config', 'vite')],
    ['two outer test blocks', `${PLAIN}const b = {\n  test: {\n  },\n}\n`],
  ])('reports a config with %s and leaves the edit to a person', (_, text) => {
    const [finding] = check(text)
    expect(finding.id).toBe('slow-tests')
    expect(finding.fix).toBeUndefined()
  })

  it.each(['^3.2.7', '^4.1.12', 'catalog:', undefined])(
    'edits nothing with Vitest %s, whose default list may be empty',
    (vitest) => {
      const [finding] = checkSlowTestReporter({
        deps: { ...deps, vitest },
        testConfig: config(PLAIN),
      })
      expect(finding.fix).toBeUndefined()
      expect(finding.detail).toContain("'default'")
    },
  )

  it('asks each workspace member where the root starts no tests', () => {
    const memberTests = [
      { deps, testConfig: config(PLAIN, 'apps/web/vitest.config.ts') },
      {
        deps: { vitest: '^5.1.2' },
        testConfig: config(PLAIN, 'apps/api/vitest.config.ts'),
      },
      { deps, testConfig: config(PLAIN, 'apps/old/jest.config.ts') },
    ]
    const ask = (testConfig) =>
      checkSlowTestReporter({ deps, testConfig, memberTests }).map(
        ({ fix, message }) => [fix.path, message],
      )
    expect(ask(null)).toEqual([
      [
        '/repo/apps/web/vitest.config.ts',
        'apps/web/vitest.config.ts does not name the slow tests',
      ],
    ])
    expect(ask(config(PLAIN))).toEqual([
      [
        '/repo/vitest.config.ts',
        'vitest.config.ts does not name the slow tests',
      ],
    ])
  })

  it('asks nothing where the reporter cannot run', () => {
    const testConfig = config(PLAIN)
    const old = { '@syntopica/test-quality': '^0.9.0' }
    expect(checkSlowTestReporter({ deps: old, testConfig })).toEqual([])
    expect(checkSlowTestReporter({ deps: {}, testConfig })).toEqual([])
    expect(checkSlowTestReporter({ deps, testConfig: null })).toEqual([])
    expect(
      checkSlowTestReporter({
        deps,
        testConfig: config(PLAIN, 'jest.config.ts'),
      }),
    ).toEqual([])
  })
})
