/* eslint-disable security/detect-non-literal-fs-filename -- every path is under templates/nextjs-app */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const template = new URL('../templates/nextjs-app/', import.meta.url)
const read = (file) => readFileSync(new URL(file, template), 'utf8')

test('next dev leaves the tracked files of the Next.js template alone', () => {
  assert.match(read('next.config.ts'), /^ {2}agentRules: false,$/m)
  assert.match(read('next.config.ts'), /^ {4}agentUpgrade: false,$/m)
  assert.ok(read('.gitignore').split('\n').includes('next-env.d.ts'))
})
