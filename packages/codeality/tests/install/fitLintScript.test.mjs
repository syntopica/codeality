import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { fitLintScript } from '../../src/install/fitLintScript.mjs'

describe('fitLintScript', () => {
  let directory

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'fit-lint-'))
    await mkdir(join(directory, 'src'))
  })

  afterEach(async () => {
    await rm(directory, { recursive: true, force: true })
  })

  it('keeps the folders the project has', async () => {
    await expect(
      fitLintScript('eslint app src --max-warnings 0', directory),
    ).resolves.toBe('eslint src --max-warnings 0')
  })

  it('keeps the type generator in front of ESLint', async () => {
    await expect(
      fitLintScript(
        'next typegen && eslint app src --max-warnings 0',
        directory,
      ),
    ).resolves.toBe('next typegen && eslint src --max-warnings 0')
  })
})
