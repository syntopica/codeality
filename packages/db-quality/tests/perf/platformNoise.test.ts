import { describe, expect, it } from 'vitest'

import { PLATFORM_NOISE } from '@/perf/PLATFORM_NOISE.js'

const isNoise = (text: string): boolean =>
  PLATFORM_NOISE.some((pattern) => pattern.test(text))

describe('PLATFORM_NOISE', () => {
  it('drops the statements Supabase and PostgREST run on their own', () => {
    for (const text of [
      'select pg_sleep($1)',
      'SELECT name FROM pg_timezone_names',
      'WITH -- Recursively get the base types of domains base_types AS (',
      'SELECT wal->>$5 as type, wal->>$6 as schema',
      'COPY public.llm_debug_events (id) TO STDOUT',
      'select * from pg_stat_statements',
      "select coalesce(json_agg(t), '[]'::json) from (select 1) t",
    ])
      expect(isNoise(text)).toBe(true)
  })
  it('keeps the application', () => {
    expect(isNoise('WITH pgrst_source AS (SELECT 1)')).toBe(false)
    expect(isNoise('select public.ping_generation_worker()')).toBe(false)
  })
  it('is written so that PostgreSQL reads each pattern as JavaScript does', () => {
    for (const { source, flags } of PLATFORM_NOISE) {
      expect(source).not.toMatch(/'|\\[^()]/)
      expect(['', 'i']).toContain(flags)
    }
  })
})
