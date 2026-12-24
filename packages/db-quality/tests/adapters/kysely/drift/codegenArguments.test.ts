import { describe, expect, it } from 'vitest'

import { codegenArguments } from '@/adapters/kysely/drift/codegenArguments.js'

describe('codegenArguments', () => {
  it('asks for camelCase names only when the project uses them', () => {
    expect(codegenArguments('out', 'mysql', true)).toContain('--camel-case')
    expect(codegenArguments('out', 'mysql', false)).not.toContain(
      '--camel-case',
    )
  })

  it.each(['postgres', 'mysql'] as const)(
    'installs the typescript kysely-codegen requires without declaring it, for %s',
    (dialect) => {
      const args = codegenArguments('out', dialect, false)
      const packages = args.filter((_, i) => args[i - 1] === '--package')
      expect(packages).toContain('typescript@5')
    },
  )
})
