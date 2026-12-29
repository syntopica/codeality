/* eslint-disable security/detect-non-literal-fs-filename -- every path comes from the table below or from a committed document */
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'

const read = (path) =>
  readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')

const DOCUMENTS = [
  ['eslint-config', 'README.md', (subpath) => `| \`${subpath.slice(1)}\``],
  [
    'eslint-config',
    'PUBLIC_API.md',
    (subpath) => `| \`@syntopica/eslint-config${subpath.slice(1)}\``,
  ],
  ['tsconfig', 'README.md', (subpath) => `| \`${subpath}\``],
]

test('every exported preset has a row in the package documents', () => {
  for (const [name, document, row] of DOCUMENTS) {
    const { exports } = JSON.parse(read(`packages/${name}/package.json`))
    const text = read(`packages/${name}/${document}`)
    const missing = Object.keys(exports).filter(
      (subpath) => !text.includes(row(subpath)),
    )
    assert.deepEqual(missing, [], `packages/${name}/${document}`)
  }
})

test('the relative links of the maintainers guide open', () => {
  const links = read('docs/maintainers.md').matchAll(/\]\((\.[^)#]*)/g)
  for (const [, link] of links) {
    assert.ok(
      existsSync(new URL(link, new URL('../docs/', import.meta.url))),
      link,
    )
  }
})
