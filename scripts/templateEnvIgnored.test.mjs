/* eslint-disable security/detect-non-literal-fs-filename -- every path is under templates/ */
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'

const templates = new URL('../templates/', import.meta.url)

test('the templates that hold a service configuration ignore .env', () => {
  const directories = readdirSync(templates, { withFileTypes: true })
  for (const { name } of directories.filter((entry) => entry.isDirectory())) {
    const files = readdirSync(new URL(`${name}/`, templates))
    if (!files.includes('package.json') && !files.includes('pyproject.toml')) {
      continue
    }
    const lines = readFileSync(
      new URL(`${name}/.gitignore`, templates),
      'utf8',
    ).split('\n')
    assert.ok(lines.includes('.env'), name)
    assert.ok(lines.includes('!.env.example'), name)
  }
})
