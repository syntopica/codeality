import { describe, expect, it } from 'vitest'

import { slowTestReport } from '@/slow/slowTestReport.js'

const file = (name: string, seconds: number, ...tests: number[]) => ({
  file: name,
  loading: 0,
  seconds,
  tests: tests.map((time, index) => ({
    name: `case ${String(index + 1)}`,
    seconds: time,
  })),
})

describe('slowTestReport', () => {
  it('says nothing when every file and test is quick', () => {
    expect(slowTestReport([file('a.test.ts', 4.9, 1.9, 1.9)])).toBe('')
    expect(slowTestReport([])).toBe('')
  })

  it('names a slow file, its slowest test and its share, slowest first', () => {
    const report = slowTestReport([
      file('quick.test.ts', 1, 1),
      file('many.test.ts', 6, 1, 1.5),
      file('single.test.ts', 13, 2, 11),
    ])
    const lines = report.trimEnd().split('\n')
    expect(lines[0]).toContain('2 slow test files take 95% of the test time')
    expect(lines[1]).toBe(
      '  13.0 s  single.test.ts  (tests: 2, slowest 11.0 s, case 2)',
    )
    expect(lines[2]).toBe(
      '   6.0 s  many.test.ts  (hooks 3.5 s, tests: 2, slowest 1.5 s, case 2)',
    )
  })

  it('lists a quick file that holds one slow test', () => {
    expect(slowTestReport([file('a.test.ts', 2.5, 2.5)])).toContain(
      '1 slow test file takes 100%',
    )
  })

  it('keeps a file whose time is all in hooks', () => {
    expect(slowTestReport([file('hooks.test.ts', 9)])).toContain(
      '   9.0 s  hooks.test.ts  (hooks 9.0 s)\n',
    )
  })

  it('names a file that is slow to load, ahead of one with slower tests', () => {
    const lines = slowTestReport([
      file('tests.test.ts', 6, 6),
      { ...file('imports.test.ts', 0.5, 0.5), loading: 8 },
    ]).split('\n')
    expect(lines[1]).toBe(
      '   8.5 s  imports.test.ts  (loading 8.0 s, tests: 1, slowest 0.5 s, case 1)',
    )
    expect(lines[2]).toContain('tests.test.ts')
  })

  it('stops at ten files and counts the rest', () => {
    const report = slowTestReport(
      Array.from({ length: 12 }, (_, index) =>
        file(`f${String(index)}.test.ts`, 10 + index, 1),
      ),
    )
    expect(report).toContain('12 slow test files')
    expect(report).toContain('and 2 more')
    expect(report).not.toContain('f1.test.ts')
  })
})
