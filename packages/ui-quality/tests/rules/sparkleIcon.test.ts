import { describe, expect, it } from 'vitest'

import { sparkleIcon } from '@/rules/sparkleIcon.js'
import { elementBox } from '@tests/elementBox.js'
import { subjectsOf } from '@tests/subjectsOf.js'

describe('sparkleIcon', () => {
  const boxes = [
    elementBox({ id: 0, tag: 'svg', svgName: 'lucide lucide-sparkles' }),
    elementBox({ id: 1, tag: 'svg', svgName: 'lucide lucide-pencil' }),
    elementBox({ id: 2, tag: 'button', text: '✨ Shorten' }),
  ]
  it('reports the sparkle, drawn or typed, when enabled', () => {
    expect(
      subjectsOf(sparkleIcon, boxes, { enabled: ['sparkle-icon'] }),
    ).toHaveLength(2)
    expect(subjectsOf(sparkleIcon, boxes)).toEqual([])
  })
})
