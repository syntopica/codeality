/* eslint-disable security/detect-non-literal-fs-filename -- every path is under templates/ */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const templates = new URL('../templates/', import.meta.url)
const pages = [
  'astro-site/src/pages/index.astro',
  'nextjs-app/src/ui/HomePage.tsx',
  'tauri-app/src/App.tsx',
  'vite-react-app/src/App.tsx',
]

test('the skip link comes before the element it skips to', () => {
  for (const page of pages) {
    const source = readFileSync(new URL(page, templates), 'utf8')
    const link = source.indexOf('href="#content"')
    const target = source.indexOf('id="content"')
    assert.ok(link !== -1 && target !== -1, page)
    assert.ok(link < source.lastIndexOf('<', target), page)
  }
})
