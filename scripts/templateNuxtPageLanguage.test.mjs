/* eslint-disable security/detect-non-literal-fs-filename -- the path is under templates/nuxt-app */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

// Nuxt writes only the attributes it is given on <html>.
test('the nuxt-app template declares the page language', () => {
  const config = readFileSync(
    new URL('../templates/nuxt-app/nuxt.config.ts', import.meta.url),
    'utf8',
  )
  assert.match(config, /htmlAttrs: \{ lang: 'en' \}/)
})
