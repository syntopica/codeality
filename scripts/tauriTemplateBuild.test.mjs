/* eslint-disable security/detect-non-literal-fs-filename -- every path is under templates/tauri-app */
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'

const template = new URL('../templates/tauri-app/', import.meta.url)
const read = (path) => JSON.parse(readFileSync(new URL(path, template), 'utf8'))

test('the tauri-app template commits every icon the Rust crate reads', () => {
  const { bundle } = read('src-tauri/tauri.conf.json')
  // generate_context!() reads icons/icon.png on every target but Windows.
  assert.ok(bundle.icon?.includes('icons/icon.png'))
  for (const icon of bundle.icon) {
    assert.ok(existsSync(new URL(`src-tauri/${icon}`, template)), icon)
  }
})

test('the tauri-app template can run the Tauri CLI', () => {
  const { scripts, devDependencies } = read('package.json')
  assert.equal(scripts.tauri, 'tauri')
  assert.ok(devDependencies['@tauri-apps/cli'])
})
