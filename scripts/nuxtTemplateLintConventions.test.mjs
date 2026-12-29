import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const template = new URL('../templates/nuxt-app/', import.meta.url)
const { ESLint } = createRequire(new URL('package.json', template))('eslint')

// The config imports `.nuxt/eslint.config.mjs`, which `postinstall` generates.
test('the nuxt-app lint accepts the names and shapes Nuxt asks for', async () => {
  const eslint = new ESLint({ cwd: fileURLToPath(template) })
  const conventions = [
    ['app/layouts/default.vue', 'vue/multi-word-component-names'],
    ['app/error.vue', 'vue/multi-word-component-names'],
    ['app/utils/formatPrice.ts', 'code-policy/file-kind-placement'],
    ['app/middleware/auth.ts', '@typescript-eslint/promise-function-async'],
  ]
  for (const [file, rule] of conventions) {
    const { rules } = await eslint.calculateConfigForFile(file)
    assert.equal(rules[rule][0], 0, `${file}: ${rule}`)
  }
})
