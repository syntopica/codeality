import { describe, expect, it, vi } from 'vitest'

import { compileKyselyMigrations } from '@/adapters/kysely/compileKyselyMigrations.js'
import { compileNotices } from '@/adapters/kysely/compileNotices.js'
import { kyselyTempProject } from '@tests/adapters/kysely/kyselyTempProject.js'

describe('a migrations folder with a file that is not a migration', () => {
  it('skips a file of the folder without up(), and says so on stderr', async () => {
    const err: string[] = []
    const write = vi
      .spyOn(process.stderr, 'write')
      .mockImplementation((text) => {
        err.push(String(text))
        return true
      })
    const root = kyselyTempProject({
      'folder/001_a.ts': 'export const up = async () => {}\n',
      'folder/helpers.ts': 'export const now = "x"\n',
    })
    const request = {
      root,
      folder: 'folder',
      export: 'migrations',
      dialects: ['sqlite' as const],
    }
    const compiled = await compileKyselyMigrations(request)
    write.mockRestore()
    expect(compiled.map((m) => m.name)).toEqual(['001_a'])
    expect(compileNotices(`${err.join('')}printed by a migration\n`)).toEqual([
      'kysely.migrations: folder/helpers.ts exports no up() and was skipped',
    ])
    const broken = kyselyTempProject({
      'folder/001_a.ts':
        'export const up = async () => {}\nexport const down = 1\n',
    })
    await expect(
      compileKyselyMigrations({ ...request, root: broken }),
    ).rejects.toThrow(/has a down that is not a function/)
  })
})
