import { describe, expect, it } from 'vitest'

import { configFromDocument } from '@/config/configFromDocument.js'
import { ConfigError } from '@syntopica/gate-kit/ConfigError'

describe('unknown keys', () => {
  it.each([
    ['sqlite.querys', { sqlite: { files: ['a.db'], querys: {} } }],
    [
      'sqlite.queries.path',
      { sqlite: { files: ['a.db'], queries: { paths: ['q'], path: [] } } },
    ],
    ['perf.ingate', { perf: { ingate: true } }],
    ['audit.ingate', { audit: { ingate: false } }],
    [
      'supabase.appliedthrough',
      { supabase: { migrations: 'm', appliedthrough: '1' } },
    ],
    ['prisma.schemas', { prisma: { schema: 'p', schemas: [] } }],
    ['drizzle.objectName', { drizzle: { roots: ['src'], objectName: ['db'] } }],
    ['kysely.camelcase', { kysely: { roots: ['src'], camelcase: true } }],
    [
      'kysely.migrations.dialect',
      { kysely: { roots: ['src'], migrations: { module: 'm', dialect: [] } } },
    ],
    [
      'kysely.migrations.queryResponses[0].steps',
      {
        kysely: {
          roots: ['src'],
          migrations: {
            module: 'm',
            queryResponses: [{ match: 'x', rows: [], steps: 'up' }],
          },
        },
      },
    ],
    ['postgrest.root', { postgrest: { roots: ['src'], root: 'app' } }],
    [
      'disable.subjects',
      { disable: [{ code: 'BDB001', reason: 'r', subjects: 'x' }] },
    ],
  ])('rejects %s by its name', (key, sections) => {
    const read = (): unknown =>
      configFromDocument({ schemaVersion: 2, ...sections })
    expect(read).toThrow(ConfigError)
    expect(read).toThrow(`unknown key "${key}"`)
  })
})
