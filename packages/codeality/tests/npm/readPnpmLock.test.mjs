import { describe, expect, it } from 'vitest'

import { readPnpmLock } from '../../src/npm/readPnpmLock.mjs'
import { writeTree } from './writeTree.mjs'

const LOCK = `---
lockfileVersion: '9.0'

importers:

  .:
    packageManagerDependencies:
      pnpm:
        specifier: 12.28.0
        version: 12.28.0

---
lockfileVersion: '9.0'

importers:

  .:
    devDependencies:
      '@syntopica/test-quality':
        specifier: ^0.8.0
        version: 0.8.0(vitest@5.1.2)

  apps/web:
    dependencies:
      react:
        specifier: ^19.0.0
        version: 19.2.0
      '@acme/ui':
        specifier: workspace:*
        version: link:../../packages/ui
`

describe('readPnpmLock', () => {
  it('merges the importers of every YAML document and drops peer suffixes', async () => {
    const root = await writeTree({ 'pnpm-lock.yaml': LOCK })
    expect(await readPnpmLock(root)).toEqual({
      importers: {
        '.': {
          '@syntopica/test-quality': { specifier: '^0.8.0', version: '0.8.0' },
        },
        'apps/web': {
          react: { specifier: '^19.0.0', version: '19.2.0' },
          '@acme/ui': {
            specifier: 'workspace:*',
            version: 'link:../../packages/ui',
          },
        },
      },
    })
  })

  it('is null without a pnpm lock', async () => {
    expect(await readPnpmLock(await writeTree({}))).toBeNull()
  })
})
