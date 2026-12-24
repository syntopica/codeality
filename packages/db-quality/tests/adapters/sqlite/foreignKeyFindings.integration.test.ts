import { execFileSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { foreignKeyFindings } from '@/adapters/sqlite/foreignKeyFindings.js'
import type { Finding } from '@/model/Finding.js'
import { fingerprintFinding } from '@/model/fingerprintFinding.js'
import { spawnRunner } from '@/tools/spawnRunner.js'

const installed = !spawnRunner('sqlite3', ['--version'], { cwd: process.cwd() })
  .missing

const findingsFor = (sql: string): Finding[] => {
  const root = mkdtempSync(join(tmpdir(), 'dbq-'))
  execFileSync('sqlite3', [join(root, 'a.db'), sql])
  return foreignKeyFindings(spawnRunner, root, 'a.db', [])
}
const messagesFor = (sql: string): string[] =>
  findingsFor(sql)
    .map((finding) => finding.message)
    .sort()

describe.skipIf(!installed)('foreignKeyFindings with the real sqlite3', () => {
  it('names each row of a WITHOUT ROWID table with its own fingerprint', () => {
    const schema =
      'create table p (id integer primary key); create table c (a text primary key, b int references p (id), d int references p) without rowid;'
    const both = findingsFor(
      `${schema} insert into c values ('x', 9, 8), ('y', 77, null);`,
    )
    expect(both.map((finding) => finding.message).sort()).toEqual([
      "row (a='x') references missing p through b",
      "row (a='x') references missing p through d",
      "row (a='y') references missing p through b",
    ])
    expect(new Set(both.map((finding) => finding.fingerprint)).size).toBe(3)
    const [later] = findingsFor(
      `${schema} insert into c values ('y', 77, null);`,
    )
    const [earlier] = findingsFor(
      `${schema} insert into c values ('x', 9, null);`,
    )
    expect(later?.fingerprint).not.toBe(earlier?.fingerprint)
  })
  it('reads composite and quoted keys and a parent that does not exist', () => {
    expect(
      messagesFor(
        `create table "my p" (x int, y int, primary key (x, y));
         create table "c d" ("k ""1" int, k2 text, x int, y int, primary key (k2, "k ""1"), foreign key (x, y) references "my p") without rowid;
         insert into "my p" values (1, 1);
         insert into "c d" values (1, 'a', 1, 1), (2, 'b', 1, 2), (3, 'c', null, 5);
         create table e (id int primary key, g int references gone (id)) without rowid;
         insert into e values (4, 4), (5, null);`,
      ),
    ).toEqual([
      'row (id=4) references missing gone through g',
      "row (k2='b', k \"1=2) references missing my p through x, y",
    ])
  })
  it('shortens a long key in the message only', () => {
    const long = 'z'.repeat(100)
    const [one, two] = findingsFor(
      `create table p (id integer primary key); create table c (a text primary key, b int references p) without rowid; insert into c values ('${long}1', 1), ('${long}2', 1);`,
    )
    expect(one?.message.length).toBeLessThan(90)
    expect(one?.fingerprint).not.toBe(two?.fingerprint)
  })
  it('leaves the message and the fingerprint of a rowid table as they were', () => {
    const [finding] = findingsFor(
      'create table p (id integer primary key); create table c (a text primary key, b int references p); insert into c values (1, 9);',
    )
    expect(finding?.message).toBe('row 1 references missing p')
    expect(finding && fingerprintFinding(finding, 'c:1:p')).toBe(
      finding?.fingerprint,
    )
  })
})
