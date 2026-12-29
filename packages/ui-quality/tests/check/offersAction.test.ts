import { describe, expect, it } from 'vitest'

import { offersAction } from '@/check/offersAction.js'

describe('offersAction', () => {
  it('takes a shorter phone label for the longer desktop one', () => {
    expect(offersAction([' export '], ' export selected ', [])).toBe(true)
  })
  it('does not take a shorter action the desktop also offers for a longer one', () => {
    expect(
      offersAction([' delete '], ' delete account ', [
        ' delete ',
        ' delete account ',
      ]),
    ).toBe(false)
  })
})
