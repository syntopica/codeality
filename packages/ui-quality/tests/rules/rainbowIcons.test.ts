import { describe, expect, it } from 'vitest'

import { hexToRgba } from '@/color/hexToRgba.js'
import { rainbowIcons } from '@/rules/rainbowIcons.js'
import { listOf } from '@tests/listOf.js'
import { subjectsOf } from '@tests/subjectsOf.js'

describe('rainbowIcons', () => {
  const COLOURS = ['#b91c1c', '#15803d', '#1d4ed8', '#a16207', '#7e22ce']
  const icons = (count: number) =>
    listOf(5, (index) => ({
      tag: 'svg',
      svgDigest: 'dot',
      width: 20,
      height: 20,
      color: hexToRgba(COLOURS[index % count] ?? ''),
    }))
  const enabled = ['rainbow-icons']

  it('reports a list with an icon colour per row', () => {
    expect(subjectsOf(rainbowIcons, icons(5), { enabled })).toHaveLength(1)
  })
  it('accepts a few states, and is off by default', () => {
    expect(subjectsOf(rainbowIcons, icons(3), { enabled })).toEqual([])
    expect(subjectsOf(rainbowIcons, icons(5))).toEqual([])
  })
})
