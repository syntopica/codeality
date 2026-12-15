import { readdir, readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import { presetsForFramework } from '../../src/eslint/presetsForFramework.mjs'

const TEMPLATES = resolve(import.meta.dirname, '../../../../templates')
const FRAMEWORK_OF = {
  'astro-site': 'astro',
  'nestjs-app': 'nestjs',
  'nextjs-app': 'nextjs',
  'nuxt-app': 'nuxt',
  'tauri-app': 'tauri',
  'ts-package': 'ts-package',
  'vite-react-app': 'vite-react',
  'vue-app': 'vite-vue',
}

describe('presetsForFramework', () => {
  it('every template config imports the presets its framework requires', async () => {
    for (const template of await readdir(TEMPLATES)) {
      const framework = FRAMEWORK_OF[template]
      if (!framework) continue
      const text = await readFile(
        join(TEMPLATES, template, 'eslint.config.ts'),
        'utf8',
      )
      const imported = [
        ...text.matchAll(/@syntopica\/eslint-config\/([a-z-]+)/g),
      ].map((match) => match[1])
      for (const subpath of presetsForFramework(framework)) {
        expect(imported, `${template} lacks ${subpath}`).toContain(subpath)
      }
    }
  })

  it('maps nuxt to base, vite-vue and code-quality', () => {
    expect(presetsForFramework('nuxt')).toEqual([
      'base',
      'vite-vue',
      'code-quality',
    ])
  })
})
