import { mkdtemp, readdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import { eslintOverridesCheck } from '../../../src/checks/npm/eslintOverridesCheck.mjs'
import { eslintPresetsCheck } from '../../../src/checks/npm/eslintPresetsCheck.mjs'
import { gitRepo } from '../../gitRepo.mjs'

const TEMPLATES = resolve(import.meta.dirname, '../../../../../templates')
const ctxAt = (abs, deps = {}, workspaceDeps = deps) => ({
  project: { path: '.', ecosystem: 'npm', adopted: true, abs },
  npm: { deps: workspaceDeps, manifest: { dependencies: deps } },
})
const withConfig = async (text) => {
  const dir = await mkdtemp(join(tmpdir(), 'cq-eslint-check-'))
  await writeFile(join(dir, 'eslint.config.mjs'), text)
  return dir
}
const brief = (findings) =>
  findings.map((f) => [f.id, f.subject, f.level ?? 'error', f.status ?? 'open'])

describe('eslint:presets', () => {
  it('a hand-built config without presets misses every required one', async () => {
    const dir = await withConfig(`import js from '@eslint/js'
export default [js.configs.recommended, { rules: { semi: 'error' } }]
`)
    expect(brief(await eslintPresetsCheck.inspect(ctxAt(dir)))).toEqual([
      ['eslint:presets', 'base', 'error', 'open'],
      ['eslint:presets', 'node', 'error', 'open'],
      ['eslint:presets', 'code-quality', 'error', 'open'],
    ])
  })

  it('presets under the former @busirocket scope count', async () => {
    const dir =
      await withConfig(`import { createBaseConfig } from '@busirocket/eslint-config/base'
import { createNodeConfig } from '@busirocket/eslint-config/node'
import { createCodeQualityConfig } from '@busirocket/eslint-config/code-quality'
export default [...createBaseConfig(), ...createNodeConfig(), ...createCodeQualityConfig()]
`)
    expect(await eslintPresetsCheck.inspect(ctxAt(dir))).toEqual([])
  })

  it('the framework comes from the project manifest, not its workspace members', async () => {
    const dir =
      await withConfig(`import { createBaseConfig } from '@syntopica/eslint-config/base'
import { createNodeConfig } from '@syntopica/eslint-config/node'
import { createCodeQualityConfig } from '@syntopica/eslint-config/code-quality'
export default [...createBaseConfig(), ...createNodeConfig(), ...createCodeQualityConfig()]
`)
    const ctx = ctxAt(dir, { turbo: '*' }, { turbo: '*', vue: '*', nuxt: '*' })
    expect(await eslintPresetsCheck.inspect(ctx)).toEqual([])
  })

  it('accessibility is required only where there is JSX', async () => {
    const config = `import { createBaseConfig } from '@syntopica/eslint-config/base'
import { createNextjsConfig } from '@syntopica/eslint-config/nextjs'
import { createCodeQualityConfig } from '@syntopica/eslint-config/code-quality'
export default [...createBaseConfig(), ...createNextjsConfig(), ...createCodeQualityConfig()]
`
    const missing = async (source) => {
      const dir = await mkdtemp(join(tmpdir(), 'cq-eslint-check-'))
      await gitRepo(dir, { 'eslint.config.mjs': config, [source]: '' })
      return brief(await eslintPresetsCheck.inspect(ctxAt(dir, { next: '*' })))
    }
    expect(await missing('src/app/api/route.ts')).toEqual([])
    expect(await missing('src/app/page.tsx')).toEqual([
      ['eslint:presets', 'accessibility', 'error', 'open'],
    ])
  })

  it('a missing preset behind a dynamic spread is unknown', async () => {
    const dir = await withConfig(`import base from './eslint.base.js'
import extra from './eslint.extra.js'
export default [...base, ...extra]
`)
    const findings = await eslintPresetsCheck.inspect(ctxAt(dir))
    expect(findings.map((f) => f.status)).toEqual([
      'unknown',
      'unknown',
      'unknown',
    ])
  })
})

describe('eslint:overrides', () => {
  it('a baseline rule off without a reason is an error, with one it is info', async () => {
    const dir = await withConfig(`export default [
  {
    rules: {
      'unicorn/filename-case': 'off',
      // generated route names
      'code-policy/one-primary-unit': 'off',
      'some-plugin/rule': 'off',
    },
  },
]
`)
    const findings = await eslintOverridesCheck.inspect(ctxAt(dir))
    expect(findings.map((f) => [f.subject, f.level])).toEqual([
      ['unicorn/filename-case', 'error'],
      ['code-policy/one-primary-unit', 'info'],
    ])
    expect(findings[0].evidence).toEqual([
      { path: 'eslint.config.mjs', line: 4 },
    ])
  })
})

describe('local config modules', () => {
  it('a spread of a local module is read: its presets and overrides count', async () => {
    const dir = await withConfig(`import local from './eslint.local.js'
export default [...local]
`)
    await writeFile(
      join(dir, 'eslint.local.ts'),
      `import { createBaseConfig } from '@syntopica/eslint-config/base'
import { createNodeConfig } from '@syntopica/eslint-config/node'
import { createCodeQualityConfig } from '@syntopica/eslint-config/code-quality'
export default [
  ...createBaseConfig(),
  ...createNodeConfig(),
  ...createCodeQualityConfig(),
  { rules: { 'unicorn/filename-case': 'off' } },
]
`,
    )
    expect(await eslintPresetsCheck.inspect(ctxAt(dir))).toEqual([])
    const [override] = await eslintOverridesCheck.inspect(ctxAt(dir))
    expect(override).toMatchObject({
      subject: 'unicorn/filename-case',
      level: 'error',
      evidence: [{ path: 'eslint.local.ts', line: 8 }],
    })
  })

  it('a preset mapped to an object literal is read as that object', async () => {
    const dir =
      await withConfig(`import { createNodeConfig } from '@syntopica/eslint-config/node'
export default createNodeConfig().map((preset) => {
  const kept = preset.rules
  return { rules: { ...kept, 'unicorn/filename-case': 'off' } }
})
`)
    const findings = await eslintOverridesCheck.inspect(ctxAt(dir))
    expect(findings.map((f) => [f.subject, f.level])).toEqual([
      ['unicorn/filename-case', 'error'],
    ])
  })

  it('a map that returns something else stays unknown', async () => {
    const dir =
      await withConfig(`import { createNodeConfig } from '@syntopica/eslint-config/node'
export default createNodeConfig().map((preset) => adjust(preset))
`)
    expect(brief(await eslintOverridesCheck.inspect(ctxAt(dir)))).toEqual([
      ['eslint:overrides', null, 'warn', 'unknown'],
    ])
  })

  it('overrides that may hide in an unreadable part are unknown', async () => {
    const dir = await withConfig(`import { extra } from './extra.mjs'
export default [...extra()]
`)
    expect(brief(await eslintOverridesCheck.inspect(ctxAt(dir)))).toEqual([
      ['eslint:overrides', null, 'warn', 'unknown'],
    ])
  })
})

describe('the templates', () => {
  it('give no error, warning or unknown from either check', async () => {
    const deps = {
      'astro-site': { astro: '*' },
      'nestjs-app': { '@nestjs/core': '*' },
      'nextjs-app': { next: '*' },
      'nuxt-app': { nuxt: '*' },
      'tauri-app': { '@tauri-apps/api': '*' },
      'ts-package': {},
      'vite-react-app': { react: '*' },
      'vue-app': { vue: '*' },
    }
    for (const template of await readdir(TEMPLATES)) {
      if (!deps[template]) continue
      const ctx = ctxAt(join(TEMPLATES, template), deps[template])
      const findings = [
        ...(await eslintPresetsCheck.inspect(ctx)),
        ...(await eslintOverridesCheck.inspect(ctx)),
      ].filter((f) => f.level !== 'info')
      expect(findings, template).toEqual([])
    }
  })
})
