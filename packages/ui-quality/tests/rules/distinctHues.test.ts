import { describe, expect, it } from 'vitest'

import { distinctHues } from '@/rules/distinctHues.js'

describe('distinctHues', () => {
  it('counts hues a step apart, around the end of the circle too', () => {
    expect(distinctHues([10, 20, 60, 355])).toEqual([10, 60])
  })
})
