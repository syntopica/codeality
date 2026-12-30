import { mkdir, mkdtemp, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { readEslintConfig } from '../../src/eslint/readEslintConfig.mjs'

const dirWith = async (files) => {
  const dir = await mkdtemp(join(tmpdir(), 'cq-eslint-'))
  for (const [name, text] of Object.entries(files)) {
    await writeFile(join(dir, name), text)
  }
  return dir
}

const BASELINE = `import { createBaseConfig } from '@syntopica/eslint-config/base'
import { createCodeQualityConfig } from '@syntopica/eslint-config/code-quality'

export default [
  ...createBaseConfig({ tsconfigRootDir: import.meta.dirname }),
  ...createCodeQualityConfig(),
  {
    files: ['src/routes/**'],
    rules: {
      // generated route names
      'unicorn/filename-case': 'off',
      'no-console': ['warn', { allow: ['error'] }],
      eqeqeq: 0,
      'max-lines': ['error', 300],
    },
  },
]
`

describe('readEslintConfig', () => {
  it('reads preset calls and turned-down rules with their reason', async () => {
    const config = await readEslintConfig(
      await dirWith({ 'eslint.config.ts': BASELINE }),
    )
    expect(config.path).toBe('eslint.config.ts')
    expect(config.dynamic).toBe(false)
    expect(config.presets).toEqual([
      { subpath: 'base', factory: 'createBaseConfig', line: 5 },
      { subpath: 'code-quality', factory: 'createCodeQualityConfig', line: 6 },
    ])
    expect(config.overrides).toEqual([
      {
        path: 'eslint.config.ts',
        rule: 'unicorn/filename-case',
        severity: 'off',
        line: 11,
        reason: 'generated route names',
      },
      {
        path: 'eslint.config.ts',
        rule: 'no-console',
        severity: 'warn',
        line: 12,
        reason: null,
      },
      {
        path: 'eslint.config.ts',
        rule: 'eqeqeq',
        severity: 'off',
        line: 13,
        reason: null,
      },
    ])
  })

  it('a comment above the config object is the reason for its rules', async () => {
    const config = await readEslintConfig(
      await dirWith({
        'eslint.config.mjs': `export default [
  // Declaration files mirror upstream generics.
  {
    files: ['**/*.d.ts'],
    rules: { '@typescript-eslint/no-explicit-any': 'off' },
  },
]
`,
      }),
    )
    expect(config.overrides[0].reason).toBe(
      'Declaration files mirror upstream generics.',
    )
  })

  it('reads a .cts module the config spreads', async () => {
    const config = await readEslintConfig(
      await dirWith({
        'eslint.config.ts': `import local from './eslint.local'
export default [...local]
`,
        'eslint.local.cts': `export default [{ rules: { eqeqeq: 'off' } }]
`,
      }),
    )
    expect(config.dynamic).toBe(false)
    expect(config.overrides).toMatchObject([
      { path: 'eslint.local.cts', rule: 'eqeqeq' },
    ])
  })

  it('a spread of a local import is dynamic', async () => {
    const config = await readEslintConfig(
      await dirWith({
        'eslint.config.js': `import base from './eslint.base.js'
import extra from './eslint.extra.js'
export default [...base, ...extra]
`,
      }),
    )
    expect(config).toMatchObject({ presets: [], dynamic: true })
  })

  it('reads the arguments of a wrapping call such as withNuxt or defineConfig', async () => {
    const config = await readEslintConfig(
      await dirWith({
        'eslint.config.ts': `import { createBaseConfig } from '@syntopica/eslint-config/base'
import withNuxt from './.nuxt/eslint.config.mjs'
export default await withNuxt(
  ...createBaseConfig(),
  { rules: { 'code-policy/one-primary-unit': 'off' } },
)
`,
      }),
    )
    expect(config.presets.map((preset) => preset.subpath)).toEqual(['base'])
    expect(config.overrides.map((override) => override.rule)).toEqual([
      'code-policy/one-primary-unit',
    ])
  })

  it('reads an array chained through .concat() or .flat()', async () => {
    const preamble = `import { createBaseConfig } from '@syntopica/eslint-config/base'
import { createCodeQualityConfig } from '@syntopica/eslint-config/code-quality'
`
    const concat = await readEslintConfig(
      await dirWith({
        'eslint.config.mjs': `${preamble}export default [...createBaseConfig()].concat(
  createCodeQualityConfig(),
  [{ rules: { eqeqeq: 'off' } }],
)
`,
      }),
    )
    expect(concat.dynamic).toBe(false)
    expect(concat.presets.map((preset) => preset.subpath)).toEqual([
      'base',
      'code-quality',
    ])
    expect(concat.overrides.map((override) => override.rule)).toEqual([
      'eqeqeq',
    ])
    const flat = await readEslintConfig(
      await dirWith({
        'eslint.config.mjs': `${preamble}export default [
  createBaseConfig(),
  [createCodeQualityConfig(), { rules: { eqeqeq: 'off' } }],
].flat()
`,
      }),
    )
    expect(flat.dynamic).toBe(false)
    expect(flat.presets.map((preset) => preset.subpath)).toEqual([
      'base',
      'code-quality',
    ])
    expect(flat.overrides.map((override) => override.rule)).toEqual(['eqeqeq'])
    const mapped = await readEslintConfig(
      await dirWith({
        'eslint.config.mjs': `${preamble}export default [createBaseConfig()].map((config) => config)
`,
      }),
    )
    expect(mapped).toMatchObject({ presets: [], dynamic: true })
  })

  it('a comment at the top of the config object, or above rules, is too', async () => {
    const root = await dirWith({
      'eslint.config.ts': `export default [
  {
    // Fixtures only touch temporary directories.
    files: ['tests/**'],
    rules: { 'max-lines': 'off' },
  },
  {
    files: ['scripts/**'],
    // A script prints its result.
    rules: { 'no-console': 'off' },
  },
  { files: ['src/**'], rules: { complexity: 'off' } },
]
`,
    })
    const config = await readEslintConfig(root)
    expect(config.overrides.map(({ reason }) => reason)).toEqual([
      'Fixtures only touch temporary directories.',
      'A script prints its result.',
      null,
    ])
  })

  it('a trailing comment of the previous entry or a lint pragma is no reason', async () => {
    const config = await readEslintConfig(
      await dirWith({
        'eslint.config.mjs': `export default [
  {
    rules: {
      'no-console': 'off', // the CLI prints
      eqeqeq: 'off',
      // eslint-disable-next-line no-restricted-syntax
      'no-var': 'off',
      // legacy bundle
      // prettier-ignore
      'prefer-const': 'off',
    },
  },
]
`,
      }),
    )
    expect(config.overrides.map(({ rule, reason }) => [rule, reason])).toEqual([
      ['no-console', null],
      ['eqeqeq', null],
      ['no-var', null],
      ['prefer-const', 'legacy bundle'],
    ])
  })

  it('null without a config file', async () => {
    expect(await readEslintConfig(await dirWith({}))).toBeNull()
  })

  it('never reads a local module outside the project, by path or symlink', async () => {
    const base = await mkdtemp(join(tmpdir(), 'cq-eslint-escape-'))
    const preset = `import { createBaseConfig } from '@syntopica/eslint-config/base'
export default [...createBaseConfig()]
`
    await writeFile(join(base, 'outside.js'), preset)
    await mkdir(join(base, 'project'))
    await symlink(join(base, 'outside.js'), join(base, 'project', 'linked.js'))
    for (const source of [
      '../outside.js',
      './linked.js',
      '../../../../../../dev/zero',
    ]) {
      await writeFile(
        join(base, 'project', 'eslint.config.js'),
        `import local from '${source}'\nexport default [...local]\n`,
      )
      const config = await readEslintConfig(join(base, 'project'))
      expect(config, source).toMatchObject({ presets: [], dynamic: true })
    }
  })
})
