import { describe, expect, it } from 'vitest'

import { cutWidthOf } from '@/rules/cutWidthOf.js'

import { elementBox } from '@tests/elementBox.js'

const width = (text: string): number => {
  const cell = elementBox({
    id: 0,
    tag: 'td',
    text,
    textOverflow: 'ellipsis',
    overflowX: 'hidden',
    clientWidth: 60,
    scrollWidth: 90,
  })
  return cutWidthOf(cell, [cell])
}

describe('cutWidthOf', () => {
  it('counts a cut name', () => {
    expect(width('Mediterranean Logistics Holdings')).toBe(30)
  })

  it('leaves a cut date to value-truncated', () => {
    expect(width('2026-12-28')).toBe(0)
  })
})
