import { describe, expect, it } from 'vitest'

import { definerWithoutSearchPath } from '@/rules/definerWithoutSearchPath.js'
import { findingLines } from '@tests/rules/findingLines.js'

const after = (args: string, fix: string): string[] =>
  findingLines(
    definerWithoutSearchPath,
    `create function f(${args}) returns int language sql security definer as 'select 1'`,
    fix,
  )

describe('functions matched by argument types', () => {
  it.each([
    ['p_a int', 'a integer'],
    ['x float', 'double precision'],
    ['x float(10)', 'real'],
    ['a char(3)', 'character'],
    [
      'a character varying(20), b timestamp(3) with time zone',
      'text_a varchar, timestamptz',
    ],
    ['text text, date date', 'text, d date'],
    ['a public.mood, b int[]', 'mood, other integer array'],
    ['"p_a" "text" default \'x\', inout b bit varying', 'text, varbit'],
    ['a int, out b text', 'b int'],
    ['a interval day to second', 'interval'],
    ['a time with time zone', 'timetz'],
  ])('f(%s) is f(%s)', (created, altered) => {
    expect(
      after(created, `alter function f(${altered}) set search_path = ''`),
    ).toEqual([])
    expect(after(created, `drop function f(${altered})`)).toEqual([])
  })
  it.each([
    ['a int', 'a text'],
    ['a int, b text', 'int, int'],
    ['a int', 'int[]'],
    ['a "char"', 'char'],
    ['a float4', 'float'],
    ['a char', 'varchar'],
    ['a timestamp', 'timestamp with time zone'],
  ])('f(%s) is not f(%s)', (created, altered) => {
    expect(after(created, `drop function f(${altered})`)).toEqual([
      '1 public.f',
    ])
  })
})
