import { Writable } from 'node:stream'

import { describe, expect, it } from 'vitest'

import { drained } from '@/cli/drained.js'

describe('drained', () => {
  it('waits for a slow reader to take everything written', async () => {
    let taken = 0
    const slow = new Writable({
      highWaterMark: 1,
      write: (chunk: Buffer, _encoding, done) => {
        setTimeout(() => {
          taken += chunk.length
          done()
        }, 5)
      },
    })
    slow.write('a'.repeat(100))
    slow.write('b'.repeat(100))
    await drained(slow)
    expect(taken).toBe(200)
  })
})
