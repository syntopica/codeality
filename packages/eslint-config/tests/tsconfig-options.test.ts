/* eslint-disable security/detect-non-literal-fs-filename -- every path is inside the temporary project of this test */
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { expect, it } from 'vitest'

import { createBaseConfig } from '../src/base'

/** The settings of the base preset, which ESLint keys its cache on. */
const settingsOf = (tsconfigRootDir: string): string =>
  JSON.stringify(
    createBaseConfig({ tsconfigRootDir }).flatMap((config) =>
      'settings' in config ? [config.settings] : [],
    ),
  )

it('changes its settings when an option of the tsconfig chain changes', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'options-'))
  const write = async (file: string, content: object) =>
    writeFile(path.join(root, file), JSON.stringify(content))
  try {
    await write('tsconfig.json', { extends: './shared.json' })
    await write('shared.json', { compilerOptions: { lib: ['es2024'] } })
    const before = settingsOf(root)

    expect(settingsOf(root)).toBe(before)
    await write('shared.json', { compilerOptions: { lib: ['es2024', 'dom'] } })
    expect(settingsOf(root)).not.toBe(before)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
