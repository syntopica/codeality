import { Linter } from 'eslint'
import { describe, expect, it } from 'vitest'

import rule from '@/rules/file-kind-placement.js'

const messagesFor = (cwd: string, file: string) =>
  new Linter({ cwd })
    .verify(
      'export const x = 1',
      {
        files: ['**/*.{ts,tsx}'],
        plugins: { policy: { rules: { placement: rule as never } } },
        rules: { 'policy/placement': 'error' },
      },
      `${cwd}/${file}`,
    )
    .map(({ messageId }) => messageId)

describe('file-kind-placement and the folder of the checkout', () => {
  it.each([
    '/home/app',
    '/home/store/app',
    '/home/hooks/app',
    '/home/tests/app',
  ])('reads a project in %s the same way', (cwd) => {
    const misplaced = ['invalidPlacement']
    expect(messagesFor(cwd, 'src/components/useThing.ts')).toEqual(misplaced)
    expect(messagesFor(cwd, 'useThing.ts')).toEqual(misplaced)
    expect(messagesFor(cwd, 'src/lib/use2FA.ts')).toEqual(misplaced)
    expect(messagesFor(cwd, 'src/hooks/useThing.ts')).toEqual([])
    expect(messagesFor(cwd, 'tests/useThing.ts')).toEqual([])
    expect(messagesFor(cwd, 'src/lib/user.ts')).toEqual([])
  })
})
