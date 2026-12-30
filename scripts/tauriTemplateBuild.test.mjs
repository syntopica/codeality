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

test('the tauri-app template CI lints the Rust crate with the current linter', () => {
  const workflow = readFileSync(
    new URL('.github/workflows/ci.yml', template),
    'utf8',
  )
  const manifest = readFileSync(
    new URL('../packages/cargo-baseline/Cargo.toml', import.meta.url),
    'utf8',
  )
  const [, version] = /^version = "(.+)"$/m.exec(manifest)
  assert.match(workflow, /working-directory: src-tauri\n/)
  assert.match(workflow, /cargo fmt --all --check\n/)
  assert.match(workflow, /cargo clippy .*-D warnings/)
  assert.match(workflow, /cargo test --workspace\n/)
  assert.match(
    workflow,
    /cargo-deny-action@[\s\S]*?manifest-path: src-tauri\/Cargo\.toml\n/,
  )
  assert.ok(workflow.includes(`--tag cargo-baseline-v${version} `))
  assert.match(workflow, /cargo baseline check\n/)
})

test('the tauri-app template format check skips what Cargo writes', () => {
  const ignored = readFileSync(new URL('.prettierignore', template), 'utf8')
  const lines = ignored.split('\n')
  assert.ok(lines.includes('src-tauri/target/'))
  assert.ok(lines.includes('src-tauri/gen/schemas/'))
})

test('this repository runs the Rust commands of the tauri-app template', () => {
  const commands = (path) =>
    readFileSync(new URL(path, import.meta.url), 'utf8').match(
      /cargo (?:fmt|clippy|test|baseline check).*/g,
    )
  const ours = commands('../.github/workflows/ci.yml')
  for (const command of commands(
    '../templates/tauri-app/.github/workflows/ci.yml',
  )) {
    assert.ok(ours.includes(command), command)
  }
})
