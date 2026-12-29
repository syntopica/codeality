import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it, vi } from 'vitest'

import { baselineCommand } from '@/commands/baselineCommand.js'
import { checkCommand } from '@/commands/checkCommand.js'

const runCheck = vi.hoisted(() => vi.fn())
vi.mock('@/check/runCheck.js', () => ({ runCheck }))

const project = (): string => {
  const root = mkdtempSync(join(tmpdir(), 'broken-baseline-'))
  writeFileSync(
    join(root, 'codeality-ui.json'),
    JSON.stringify({
      baseUrl: 'http://localhost:3000',
      routes: [{ path: '/' }],
    }),
  )
  writeFileSync(join(root, '.codeality-ui-baseline.json'), '<<<<<<< HEAD\n')
  return root
}

describe('a baseline that is not valid JSON', () => {
  it.each([
    ['check', checkCommand, []],
    ['baseline check', baselineCommand, ['check']],
  ])(
    'stops %s with exit 2 and the file name before any capture',
    async (_name, command, argv) => {
      const errors: string[] = []
      const code = await command(argv, {
        root: project(),
        stdout: () => {},
        stderr: (text) => errors.push(text),
      })
      expect(code).toBe(2)
      expect(errors.join('')).toContain(
        '.codeality-ui-baseline.json is not valid JSON',
      )
      expect(runCheck).not.toHaveBeenCalled()
    },
  )
})
