import { describe, expect, it } from 'vitest'

import { PLANNABLE_STATEMENT } from '@/perf/PLANNABLE_STATEMENT.js'

// The pattern runs in PostgreSQL with `~*`, and its word boundary is \y there;
// the rest of it reads the same in both dialects.
const isPlannable = (statement: string): boolean =>
  statement
    .toLowerCase()
    .search(PLANNABLE_STATEMENT.replace(String.raw`\y`, String.raw`\b`)) === 0

const SECRET = "create role r password 'x'"

describe('PLANNABLE_STATEMENT', () => {
  it.each([
    'select 1',
    '  \n WITH a as (select 1) select * from a',
    '-- name: CountBig :one\nselect count(*) from big',
    '-- one\r\n-- two\n\n update big set k = 1',
    '/* leading */ select 1',
    '/** many\n * lines **/ insert into t values (1)',
    '/* a /* nested */ b */ select 1',
    '/**/select 1',
    '(select 1) union all (select 2)',
    '( /* a */ (select 1) -- b\n union select 2) union select 3',
  ])('keeps %j', (statement) => {
    expect(isPlannable(statement)).toBe(true)
  })
  it.each([
    SECRET,
    `-- select\n${SECRET}`,
    `-- x select ${SECRET}`,
    `/* select */ ${SECRET}`,
    `/* */ ${SECRET} /* */ select`,
    `/* a /* b */ select 1 */ ${SECRET}`,
    `/*/ select 1 */ ${SECRET}`,
    `/* /*/ */ select 1 */ ${SECRET}`,
    "set app.token = 'select'",
    'do $$ begin perform 1; end $$',
    '/* a */ explain (analyze) select 1',
    '-- a\nexplain select 1',
    'selection 1',
  ])('leaves out %j', (statement) => {
    expect(isPlannable(statement)).toBe(false)
  })
})
