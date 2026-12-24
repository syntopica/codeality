import { describe, expect, it } from 'vitest'

import { findingsFor } from '@tests/postgrest/findingsFor.js'

const orders = `create table orders (id uuid primary key, org_id int, status text, created_at timestamptz);
create index on orders (org_id, status);`
const members =
  'create table members (org_id uuid, user_id uuid, role text, primary key (org_id, user_id));'
const partial = `create table accounts (id uuid primary key, org_id int, email text, is_default boolean, deleted_at timestamptz);
create unique index on accounts (org_id) include (email) where is_default;
create unique index on accounts (email) where (deleted_at is null);`

describe('BDB803 beside other filters', () => {
  it.each([
    ".eq('id', x).eq('created_at', x).single()",
    ".in('id', xs).eq('created_at', x)",
    ".eq('org_id', x).eq('status', 'x').limit(10)",
    ".eq('status', 'x').in('org_id', xs).limit(10)",
  ])('accepts %s', (filters) => {
    expect(
      findingsFor(orders, `await db.from('orders').select('id')${filters}`),
    ).toEqual([])
  })
  it.each([
    [".eq('status', 'x').limit(10)", 'orders.status'],
    [".gt('org_id', x).eq('status', 'x').limit(10)", 'orders.status'],
    [".eq('org_id', x).eq('created_at', x).limit(10)", 'orders.created_at'],
    [".gt('id', x).eq('created_at', x).limit(10)", 'orders.created_at'],
  ])('reports %s', (filters, subject) => {
    expect(
      findingsFor(orders, `await db.from('orders').select('id')${filters}`),
    ).toEqual([`BDB803 ${subject}`])
  })
  it('does not count an expression before the column as filtered', () => {
    expect(
      findingsFor(
        'create table t (a text, b int); create index on t (lower(a), b);',
        "await db.from('t').select('b').eq('b', 1).limit(1)",
      ),
    ).toEqual(['BDB803 t.b'])
  })
})

describe('a unique key of several columns', () => {
  it('bounds a read that fixes all of it, in any order', () => {
    const read = "await db.from('members').select('role')"
    expect(
      findingsFor(members, `${read}.eq('org_id', x).eq('user_id', x)`),
    ).toEqual([])
    expect(
      findingsFor(members, `${read}.eq('user_id', x).eq('org_id', x)`),
    ).toEqual([])
  })
  it('does not bound a read that fixes a part of it', () => {
    const read = "await db.from('members').select('role')"
    expect(findingsFor(members, `${read}.eq('org_id', x)`)).toEqual([
      'BDB802 members',
    ])
    expect(findingsFor(members, `${read}.eq('user_id', x)`)).toEqual([
      'BDB802 members',
      'BDB803 members.user_id',
    ])
  })
})

describe('a partial unique index', () => {
  const read = "await db.from('accounts').select('id')"
  it('does not bound a read of its column, which stays indexed', () => {
    expect(findingsFor(partial, `${read}.eq('org_id', x)`)).toEqual([
      'BDB802 accounts',
    ])
  })
  it('bounds a read that filters the column of its condition too', () => {
    expect(
      findingsFor(partial, `${read}.eq('email', x).is('deleted_at', null)`),
    ).toEqual([])
    expect(
      findingsFor(
        `${partial} alter table accounts rename column deleted_at to gone_at;`,
        `${read}.eq('email', x).is('gone_at', null)`,
      ),
    ).toEqual([])
  })
  it('goes with the column of its condition', () => {
    expect(
      findingsFor(
        `${partial} alter table accounts drop column deleted_at;`,
        `${read}.eq('email', x).limit(1)`,
      ),
    ).toEqual(['BDB803 accounts.email'])
  })
  it('leaves a unique index without a condition unique', () => {
    expect(
      findingsFor(
        'create table t (a int, b int); create unique index on t (a) include (b) nulls not distinct with (fillfactor = 70);',
        "await db.from('t').select('b').eq('a', x)",
      ),
    ).toEqual([])
  })
})

describe('.in() on a unique column', () => {
  it('bounds the read, as BDB804 advises', () => {
    expect(
      findingsFor(orders, "await db.from('orders').select('id').in('id', xs)"),
    ).toEqual([])
  })
  it('does not bound a read on another column, nor an exact count', () => {
    expect(
      findingsFor(
        orders,
        "await db.from('orders').select('id').in('org_id', xs)",
      ),
    ).toEqual(['BDB802 orders'])
    expect(
      findingsFor(
        orders,
        "await db.from('orders').select('id', { count: 'exact' }).in('id', xs)",
      ),
    ).toEqual(['BDB805 orders'])
  })
})

describe('the tables the rules judge', () => {
  it.each([
    'create index legacy_created on public.legacy (created_at);',
    'alter table legacy add constraint legacy_code unique (code);',
  ])('leave out one the migrations never created: %s', (sql) => {
    expect(
      findingsFor(sql, "await db.from('legacy').select('id').eq('id', x)"),
    ).toEqual([])
  })
  it('keep a created table that was renamed', () => {
    expect(
      findingsFor(
        'create unlogged table if not exists old (id int, a int); alter table old rename to t; alter table t set schema app;',
        "await db.schema('app').from('t').select('id').eq('a', x)",
      ),
    ).toEqual(['BDB802 t', 'BDB803 t.a'])
  })
  it('match a mixed-case name, reported as the source writes it', () => {
    const sql = 'create table "Users" ("Id" int primary key, "Name" text);'
    const read = "from('Users').select('Id').eq('Name', x)"
    const found = ['BDB802 Users', 'BDB803 Users.Name']
    expect(findingsFor(sql, `await db.${read}`)).toEqual(found)
    expect(findingsFor(sql, `await db.schema('public').${read}`)).toEqual(found)
    expect(findingsFor(sql, `await db.schema(x).${read}`)).toEqual([])
  })
})
