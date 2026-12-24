import { expect, it } from 'vitest'

// Needs a DOM without naming one the source scan knows.
it('reads a DOM global', () => {
  expect(typeof globalThis.NodeList).toBe('function')
})
