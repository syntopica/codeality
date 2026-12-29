/* eslint-disable security/detect-non-literal-fs-filename -- every path is a committed document or manifest */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const read = (path) =>
  readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const manifest = (path) => JSON.parse(read(`${path}/package.json`))

const template = manifest('templates/nextjs-app')
const EXPECTED = {
  packageManager: template.packageManager,
  'eslint-plugin-code-policy': `^${manifest('packages/eslint-plugin-code-policy').version}`,
  'eslint-plugin-sonarjs': template.devDependencies['eslint-plugin-sonarjs'],
  'eslint-plugin-jsx-a11y': template.devDependencies['eslint-plugin-jsx-a11y'],
}
const DOCUMENTS = ['accessibility', 'code-quality', 'migration', 'scripts']

test('the standards documents pin the versions the templates use', () => {
  for (const document of DOCUMENTS) {
    const text = read(`docs/standards/${document}.md`)
    for (const [name, expected] of Object.entries(EXPECTED)) {
      // eslint-disable-next-line security/detect-non-literal-regexp -- the names come from the table above
      const pin = new RegExp(`"${name}": "([^"]+)"`, 'g')
      for (const [, found] of text.matchAll(pin)) {
        assert.equal(found, expected, `${document}.md ${name}`)
      }
    }
  }
})
