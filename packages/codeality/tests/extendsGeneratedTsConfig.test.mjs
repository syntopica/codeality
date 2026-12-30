import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

import { checkTsconfigPresets } from '../src/conformance/checkTsconfigPresets.mjs'
import { extendsGeneratedTsConfig } from '../src/legacy/extendsGeneratedTsConfig.mjs'

let directory
afterEach(() => rm(directory, { recursive: true, force: true }))

const generated = async (text) => {
  directory = await mkdtemp(join(tmpdir(), 'codeality-tsconfig-'))
  await writeFile(join(directory, 'tsconfig.json'), text)
  return extendsGeneratedTsConfig(directory)
}

describe('extendsGeneratedTsConfig', () => {
  it('knows the solution file Nuxt 4 writes', async () => {
    await expect(
      generated(`{
  // https://nuxt.com/docs/guide/concepts/typescript
  "files": [],
  "references": [
    { "path": "./.nuxt/tsconfig.app.json" },
    { "path": "./.nuxt/tsconfig.server.json" }
  ]
}`),
    ).resolves.toBe(true)
  })

  it.each([
    '{ "extends": "../tsconfig.base.json" }',
    '{ "files": [], "references": [{ "path": "./tsconfig.app.json" }] }',
    '{ "files": [], "references": [{ "path": "./.storybook/tsconfig.json" }] }',
    '{ "extends": "./.nuxt/tsconfig.json"',
  ])('takes %s for authored', async (text) => {
    await expect(generated(text)).resolves.toBe(false)
  })

  it('does not ask a generated project for a preset', () => {
    const leaf = { config: '.nuxt/tsconfig.app.json', parsed: {} }
    expect(
      checkTsconfigPresets({
        tsconfigs: { solution: true, leaves: [leaf] },
        deps: { '@syntopica/tsconfig': '1' },
      }),
    ).toEqual([])
  })
})
