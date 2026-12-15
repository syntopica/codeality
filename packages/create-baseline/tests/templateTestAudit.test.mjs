import { access, readdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { readManifest } from '../bin/scaffold/readManifest.mjs'

const TEMPLATES = fileURLToPath(new URL('../../../templates', import.meta.url))

// Every npm template runs vitest, so its gate audits the suite's cost from the
// first commit: a node project loading DOM setup, a file two projects both
// run. Lint and format stay uncached in check:ci on purpose: no template hook
// runs them, and hosted CI runs cold to catch typed rules a cache left stale.
const names = []
for (const entry of await readdir(TEMPLATES, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue
  try {
    await access(`${TEMPLATES}/${entry.name}/package.json`)
    names.push(entry.name)
  } catch {
    /* not an npm template */
  }
}

describe('templates audit their test suite in check:ci', () => {
  it.each(names)('%s', async (name) => {
    const { scripts, devDependencies } = await readManifest(
      `${TEMPLATES}/${name}`,
    )
    expect(scripts['test:audit']).toBe('codeality-test check')
    expect(scripts['check:ci']).toMatch(/&& pnpm test:audit(?: &&|$)/)
    expect(devDependencies['@syntopica/test-quality']).toBe('workspace:*')
  })
})
