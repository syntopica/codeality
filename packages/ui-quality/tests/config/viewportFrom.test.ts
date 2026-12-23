import { describe, expect, it } from 'vitest'

import { screenshotName } from '@/capture/screenshotName.js'
import { viewportFrom } from '@/config/viewportFrom.js'
import { viewportLabel } from '@/model/viewportLabel.js'

describe('viewportFrom', () => {
  it('keeps textScale only when it changes the text, and names it', () => {
    const size = { width: 390, height: 844 }
    expect(viewportFrom({ ...size, textScale: 1 }, 0)).toEqual(size)
    const large = viewportFrom({ ...size, mobile: true, textScale: 1.5 }, 0)
    expect(large).toEqual({ ...size, mobile: true, textScale: 1.5 })
    expect(viewportLabel(large)).toBe('390x844 phone text-1.5x')
    expect(
      screenshotName({ route: '/', viewport: large, colorScheme: 'light' }),
    ).not.toContain(' ')
  })
})
