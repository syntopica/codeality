import { expect, it } from 'vitest'

it('adds', () => {
  expect(1 + 1).toBe(2)
})

let attempts = 0
it('passes on retry', { retry: 1 }, () => {
  attempts += 1
  expect(attempts).toBe(2)
})
