import { describe, expect, it } from 'vitest'

import { selectionPartialFailureOf } from '@/behaviour/selectionPartialFailureOf.js'

const row = (id: string, name: string) => ({
  keys: { 'data-id': id },
  texts: [name],
})

describe('selectionPartialFailureOf', () => {
  it('names the rows left out by position, never by their text', () => {
    const failure = selectionPartialFailureOf(
      'Archive',
      [row('a1', 'Alder'), row('b2', 'Birch'), row('c3', 'Cedar')],
      '{"ids":["a1"]}',
      { before: [], after: [] },
    )
    expect(failure?.message).toContain('left out: ticked rows 2, 3')
    expect(failure?.message).not.toMatch(/Birch|Cedar/)
  })
})
