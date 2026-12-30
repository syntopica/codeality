import { expect, it } from 'vitest'

import { paintedCharactersOf } from '@/pdf/paintedCharactersOf.js'

it('hides the text of mode 3 only: a clip of mode 7 can be filled', () => {
  const glyphs = [{ unicode: 'a' }]
  const { hidden } = paintedCharactersOf([
    { glyphs, mode: 0 },
    { glyphs, mode: 3 },
    { glyphs, mode: 7 },
  ])
  expect(hidden).toEqual([false, true, false])
})
