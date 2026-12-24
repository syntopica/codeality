import { describe, expect, it } from 'vitest'

import { projectPath } from '@/utils/project-path.js'

describe('projectPath', () => {
  it.each([
    ['/repo/src/a.ts', '/repo', 'src/a.ts'],
    ['/repo/src/a.ts', '/', 'repo/src/a.ts'],
    ['C:\\repo\\src\\a.ts', 'C:\\repo', 'src/a.ts'],
    ['/repo-two/a.ts', '/repo', '/repo-two/a.ts'],
    ['src/a.ts', '/repo', 'src/a.ts'],
  ])('reads %s from %s as %s', (filename, cwd, expected) => {
    expect(projectPath(filename, cwd)).toBe(expected)
  })
})
