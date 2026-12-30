/* eslint-disable security/detect-non-literal-fs-filename -- every path is under templates/ */
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import test from 'node:test'

const templates = path.join(import.meta.dirname, '..', 'templates')

// Nuxt type-checks `app/` and `server/` as separate projects.
const sourceFolders = { 'nuxt-app': ['app', 'server'] }

test('a template that enables the Vitest globals types them', () => {
  const enabling = readdirSync(templates).filter((name) => {
    const config = path.join(templates, name, 'vitest.config.ts')
    return (
      existsSync(config) &&
      /\bglobals: true\b/.test(readFileSync(config, 'utf8'))
    )
  })

  assert.ok(enabling.length > 0)
  for (const name of enabling) {
    for (const folder of sourceFolders[name] ?? ['src']) {
      const file = path.join(templates, name, folder, 'vitest-globals.d.ts')
      assert.ok(existsSync(file), `${name}/${folder} types no globals`)
      assert.match(
        readFileSync(file, 'utf8'),
        /reference types="vitest\/globals"/,
      )
    }
  }
})
