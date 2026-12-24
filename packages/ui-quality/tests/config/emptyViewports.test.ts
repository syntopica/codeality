import { describe, expect, it } from 'vitest'

import { configFromDocument } from '@/config/configFromDocument.js'
import { ConfigError } from '@syntopica/gate-kit/ConfigError'

const DOCUMENT = { baseUrl: 'https://x.test', routes: ['/'] }

describe('viewports', () => {
  it('rejects an empty list, which would measure nothing and pass', () => {
    const read = (): unknown =>
      configFromDocument({ ...DOCUMENT, viewports: [] })
    expect(read).toThrow(ConfigError)
    expect(read).toThrow('viewports must name at least one size')
  })
  it('falls back to the default sizes when absent', () => {
    expect(configFromDocument(DOCUMENT).viewports.length).toBeGreaterThan(0)
  })
})
