import { describe, expect, it } from 'vitest'

import { ConfigError } from '../src/ConfigError.js'
import { rejectUnknownKeys } from '../src/rejectUnknownKeys.js'

describe('rejectUnknownKeys', () => {
  it('names the unknown key, its section and the keys it expects', () => {
    const read = (): void => {
      rejectUnknownKeys(
        { slowMs: 1, ingate: true },
        ['slowMs', 'inGate'],
        'perf',
      )
    }
    expect(read).toThrow(ConfigError)
    expect(read).toThrow('unknown key "perf.ingate"; expected slowMs, inGate')
    expect(() => {
      rejectUnknownKeys({ palete: {} }, ['palette'])
    }).toThrow('unknown key "palete"; expected palette')
  })
  it('accepts a section with known keys only', () => {
    expect(() => {
      rejectUnknownKeys({ a: 1 }, ['a', 'b'], 's')
    }).not.toThrow()
  })
})
