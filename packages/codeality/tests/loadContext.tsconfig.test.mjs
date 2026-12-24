import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, beforeEach, expect, it } from 'vitest'

import { loadContext } from '../src/conformance/loadContext.mjs'

let root
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'codeality-tsconfig-'))
  await writeFile(join(root, 'package.json'), '{}')
})
afterEach(() => rm(root, { recursive: true, force: true }))

const read = async (text) => {
  await writeFile(join(root, 'tsconfig.json'), text)
  return (await loadContext(root, {})).tsconfigs?.root
}

it('reads a tsconfig whose globs look like comments', async () => {
  const parsed = await read(`{
    // Aliases.
    "$schema": "https://example.com/tsconfig",
    "compilerOptions": { "paths": { "@/*": ["./src/*"], "~/*": ["./app/*"] } },
    "include": ["src/**/*.ts", "tests/**/*.ts"],
  }`)
  expect(parsed.compilerOptions.paths).toEqual({
    '@/*': ['./src/*'],
    '~/*': ['./app/*'],
  })
  expect(parsed.include).toEqual(['src/**/*.ts', 'tests/**/*.ts'])
})

it('guesses nothing from a tsconfig it cannot parse', async () => {
  expect(await read('{ "include": [')).toBeUndefined()
})
