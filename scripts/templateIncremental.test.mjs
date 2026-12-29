/* eslint-disable security/detect-non-literal-fs-filename -- every path is under templates/ or a temporary project */
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const templates = new URL('../templates/', import.meta.url)

test('a template asks for a native compiler that drops a stale incremental cache', () => {
  for (const name of readdirSync(templates)) {
    const manifest = new URL(`${name}/package.json`, templates)
    if (!existsSync(manifest)) continue
    const { devDependencies } = JSON.parse(readFileSync(manifest, 'utf8'))
    const native = devDependencies?.['@typescript/native']
    // 7.0 kept the results made under the previous `lib` or `strict`.
    if (native) assert.equal(native, 'npm:typescript@^7.1.2', name)
  }
})

test('the installed native compiler rechecks after `lib` changes', () => {
  const tsc = fileURLToPath(
    new URL('ts-package/node_modules/@typescript/native/bin/tsc', templates),
  )
  const root = mkdtempSync(path.join(tmpdir(), 'incremental-'))
  const exitWithLib = (lib) => {
    writeFileSync(
      path.join(root, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: { incremental: true, noEmit: true, types: [], lib },
        include: ['name.ts'],
      }),
    )
    return spawnSync(process.execPath, [tsc, '-p', root]).status
  }
  try {
    writeFileSync(path.join(root, 'name.ts'), 'export const n = window.name\n')
    assert.notEqual(exitWithLib(['es2024']), 0)
    assert.equal(exitWithLib(['es2024', 'dom']), 0)
    assert.notEqual(exitWithLib(['es2024']), 0)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
