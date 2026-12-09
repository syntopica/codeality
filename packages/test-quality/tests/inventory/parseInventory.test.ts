import { expect, it } from 'vitest'

import { parseInventory } from '@/inventory/parseInventory.js'

it('accepts Vitest 3 cursor controls around the JSON payload', () => {
  const escape = String.fromCharCode(27)
  const files = [{ file: 'a.test.ts', project: '', environment: 'node' }]
  expect(
    parseInventory(
      `startup\n${escape}[?25l${JSON.stringify(files)}\n${escape}[?25h`,
    ),
  ).toEqual(files)
})
