import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { journalPath } from '../../src/install/journalPath.mjs'
import { lockInstall } from '../../src/install/lockInstall.mjs'
import { runInstallInProcess } from '../cli/runInstallInProcess.mjs'
import { gitRepo } from '../gitRepo.mjs'

describe('the journal in a dry run', () => {
  it.skipIf(process.platform === 'win32')(
    'is a running install while the lock is held, and an interrupted one after',
    async () => {
      const root = await gitRepo(
        await mkdtemp(join(tmpdir(), 'codeality-leftover-')),
        { 'package.json': '{}\n' },
      )
      await writeFile(await journalPath(root), '{"files":{}}')
      const release = await lockInstall(root)
      const running = await runInstallInProcess([root, '--offline'])
      await release()
      expect(running.stderr).toContain('another install --write is running')
      expect(running.stderr).not.toContain('stopped part-way')
      const after = await runInstallInProcess([root, '--offline'])
      expect(after.stderr).toContain('stopped part-way')
    },
  )
})
