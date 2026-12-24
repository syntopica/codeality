import { it } from 'vitest'

import { gone } from './gone.mjs'

it('never runs', () => {
  gone()
})
