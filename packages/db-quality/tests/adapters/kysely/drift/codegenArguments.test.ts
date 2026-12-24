import { describe, expect, it } from 'vitest'

import { codegenArguments } from '@/adapters/kysely/drift/codegenArguments.js'

describe('codegenArguments', () => {
  it('asks for camelCase names only when the project uses them', () => {
    expect(codegenArguments('out', 'mysql', true)).toContain('--camel-case')
    expect(codegenArguments('out', 'mysql', false)).not.toContain(
      '--camel-case',
    )
  })
})
