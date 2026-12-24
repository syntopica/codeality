import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { loadTypeScript } from '@/postgrest/loadTypeScript.js'
import { ToolMissingError } from '@/tools/ToolMissingError.js'

describe('loadTypeScript', () => {
  it('loads the compiler from the first base that resolves it', () => {
    const empty = join(mkdtempSync(join(tmpdir(), 'dbq-ts-')), 'package.json')
    const ts = loadTypeScript([empty, import.meta.url])
    expect(typeof ts.createSourceFile).toBe('function')
  })
  it('names the package to install when typescript has no compiler API', () => {
    const root = mkdtempSync(join(tmpdir(), 'dbq-ts-'))
    const native = join(root, 'node_modules/typescript')
    mkdirSync(native, { recursive: true })
    writeFileSync(join(native, 'index.js'), "exports.version = '7.0.2'")
    expect(() => loadTypeScript([join(root, 'package.json')])).toThrow(
      /typescript 7\.0\.2 has none; install "typescript": "npm:@typescript\/typescript6/,
    )
  })
  it('throws ToolMissingError when no base resolves it', () => {
    const empty = join(mkdtempSync(join(tmpdir(), 'dbq-ts-')), 'package.json')
    expect(() => loadTypeScript([empty])).toThrow(ToolMissingError)
    expect(() => loadTypeScript([empty])).toThrow(/PostgREST rules/)
  })
})
