import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, it } from 'vitest'

import { loadContext } from '../src/conformance/loadContext.mjs'

it('reads the workflows of a nested project at the repository root', async () => {
  const root = await mkdtemp(join(tmpdir(), 'codeality-nested-'))
  try {
    await mkdir(join(root, '.git'))
    await mkdir(join(root, '.github/workflows'), { recursive: true })
    await writeFile(join(root, '.github/workflows/ci.yml'), 'on:\n  push:\n')
    await mkdir(join(root, 'apps/crm'), { recursive: true })
    await writeFile(join(root, 'package.json'), '{}')
    await writeFile(join(root, 'apps/crm/package.json'), '{}')

    const nested = await loadContext(join(root, 'apps/crm'), {})
    expect(nested.workflows.map(({ name }) => name)).toEqual(['ci.yml'])
    expect(nested.nested).toBe(true)
    expect((await loadContext(root, {})).nested).toBe(false)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
