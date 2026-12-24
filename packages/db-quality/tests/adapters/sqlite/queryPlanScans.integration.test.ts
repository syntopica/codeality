import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { beforeAll, describe, expect, it } from 'vitest'

import { runSqliteQueryChecks } from '@/adapters/sqlite/runSqliteQueryChecks.js'
import { spawnRunner } from '@/tools/spawnRunner.js'

const installed = !spawnRunner('sqlite3', ['--version'], { cwd: process.cwd() })
  .missing

const JOBS_SCAN = 'BDB406 jobs'
const SCHEMA = [
  'create table jobs (id integer primary key, status text, account_id int, created int, n int);',
  'create index jc on jobs (created);',
  'create table small (id integer primary key, status text);',
  'create table runs (id integer primary key, job_id int, kind text);',
  'create index rj on runs (job_id);',
  'create view v_jobs as select j.id, j.status, j.account_id -- all of them',
  'from jobs j;',
  'create view v_nested as select id, status, account_id from v_jobs;',
  'with recursive t(i) as (select 1 union all select i + 1 from t where i < 2000) insert into jobs (status, account_id, created) select i % 5, i, i from t;',
  'insert into runs (job_id) select id from jobs;',
].join('\n')

describe.skipIf(!installed)(
  'the scans BDB406 and BDB404 read in a plan',
  () => {
    let root = ''
    beforeAll(() => {
      root = mkdtempSync(join(tmpdir(), 'dbq-'))
      mkdirSync(join(root, 'sql'))
      execFileSync('sqlite3', [join(root, 'dev.db'), SCHEMA])
    })
    /** The code and subject of every finding on one statement. */
    const check = (sql: string): string[] => {
      writeFileSync(join(root, 'sql/q.sql'), sql)
      return runSqliteQueryChecks(
        spawnRunner,
        root,
        { paths: ['sql'], exclude: [], database: 'dev.db', minRows: 1000 },
        [],
      ).map((finding) => `${finding.code} ${finding.subject}`)
    }

    it.each([
      'SELECT id, status FROM jobs ORDER BY created DESC LIMIT 20;',
      'SELECT id, status FROM jobs j ORDER BY id DESC LIMIT ?1;',
      'SELECT EXISTS(SELECT 1 FROM jobs);',
      'SELECT NOT EXISTS (SELECT 1 FROM jobs LIMIT 1) AS empty;',
    ])('accepts a read that stops after its rows: %s', (sql) => {
      expect(check(sql)).toEqual([])
    })
    it.each([
      'SELECT id FROM jobs WHERE status = ?1 LIMIT 20;',
      'SELECT id FROM jobs ORDER BY status LIMIT 20;',
      'SELECT id FROM jobs ORDER BY id LIMIT 20 OFFSET 1900;',
      'SELECT id FROM jobs ORDER BY id LIMIT 1900, 20;',
      'SELECT id FROM jobs ORDER BY id LIMIT -1;',
      'SELECT id FROM jobs ORDER BY id LIMIT 5000;',
      'SELECT DISTINCT created FROM jobs LIMIT 5;',
      'SELECT created FROM jobs GROUP BY created LIMIT 5;',
      'SELECT count(*) FROM jobs LIMIT 1;',
      'SELECT EXISTS(SELECT 1 FROM jobs WHERE status = ?1);',
      'SELECT id FROM (SELECT id FROM jobs WHERE status = ?1) LIMIT 5;',
    ])('reports a read that LIMIT or EXISTS does not bound: %s', (sql) => {
      expect(check(sql)).toEqual([JOBS_SCAN])
    })

    it.each(['v_jobs', 'v_nested', 'v_jobs j', 'main.jobs j', '[jobs] j'])(
      'reads the scan of %s as one of jobs, and keeps the guard',
      (source) => {
        expect(check(`SELECT id FROM ${source} WHERE status = ?1;`)).toEqual([
          JOBS_SCAN,
        ])
        expect(
          check(
            `SELECT id FROM ${source} WHERE (?1 IS NULL OR account_id = ?1);`,
          ),
        ).toEqual(['BDB404 ?1', JOBS_SCAN])
      },
    )
    it('keeps the guard when a scan cannot be resolved, without naming a table', () => {
      expect(
        check('SELECT name FROM sqlite_master WHERE ?1 IS NULL OR name = ?1;'),
      ).toEqual(['BDB404 ?1'])
    })
    it.each([
      'SELECT id FROM jobs WHERE id = ?2 AND (?1 IS NULL OR status = ?1);',
      'SELECT id FROM v_jobs WHERE id = ?2 AND (?1 IS NULL OR status = ?1);',
      'SELECT j.id FROM json_each(?2) e JOIN jobs j ON j.id = e.value WHERE (?1 IS NULL OR j.status = ?1);',
      'WITH pick(id) AS (VALUES (1), (2)) SELECT j.id FROM pick p JOIN jobs j ON j.id = p.id WHERE (?1 IS NULL OR j.status = ?1);',
      'SELECT j.id FROM (SELECT id FROM jobs WHERE id > ?2 LIMIT 5) s JOIN jobs j ON j.id = s.id WHERE (?1 IS NULL OR j.status = ?1);',
    ])('drops a guard beside an indexed filter: %s', (sql) => {
      expect(check(sql)).toEqual([])
    })

    it('reports the large arm of a UNION whose arms share an alias', () => {
      const arm = (table: string, filter: string): string =>
        `SELECT x.id FROM ${table} x WHERE x.${filter} = ?1`
      const big = arm('jobs', 'status')
      const little = arm('small', 'status')
      expect(check(`${big} UNION ALL ${little};`)).toEqual([JOBS_SCAN])
      expect(check(`${little} UNION ALL ${big};`)).toEqual([JOBS_SCAN])
      expect(
        check(`WITH u AS (${big} UNION ALL ${little}) SELECT count(*) FROM u;`),
      ).toEqual([JOBS_SCAN])
      expect(check(`${arm('jobs', 'id')} UNION ALL ${little};`)).toEqual([])
      expect(check(`${little} UNION ALL ${arm('jobs', 'id')};`)).toEqual([])
    })
    it('does not blame a table for the scan of a CTE under the same alias', () => {
      const query = (filter: string): string =>
        `WITH busy AS MATERIALIZED (SELECT j.id, j.status FROM jobs j WHERE j.${filter} = ?1 LIMIT 50) SELECT j.id FROM busy j ORDER BY j.status;`
      expect(check(query('created'))).toEqual([])
      expect(check(query('status'))).toEqual([JOBS_SCAN])
    })

    it('exempts the written table alone from a write with no WHERE of its own', () => {
      expect(
        check(
          'UPDATE jobs SET n = (SELECT count(*) FROM runs WHERE runs.job_id = jobs.id);',
        ),
      ).toEqual([])
      expect(
        check(
          'UPDATE jobs AS j SET n = (SELECT count(*) FROM runs WHERE runs.kind = j.status);',
        ),
      ).toEqual(['BDB406 runs'])
      expect(
        check(
          'UPDATE jobs SET n = (SELECT count(*) FROM jobs k WHERE k.status = jobs.status);',
        ),
      ).toEqual([JOBS_SCAN])
      expect(check('UPDATE jobs SET n = 1 WHERE status = ?1;')).toEqual([
        JOBS_SCAN,
      ])
    })
  },
)
