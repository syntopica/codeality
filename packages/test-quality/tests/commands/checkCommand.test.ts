import { expect, it } from 'vitest'

import { runCli } from '@/cli/runCli.js'
import type { Report } from '@/model/Report.js'
import { InventoryError } from '@/tools/InventoryError.js'
import { commandIoFor } from '@tests/commands/commandIoFor.js'

// consumer-ba, 2026-12-15: at a monorepo root without vitest, check exited 3
// with an empty stdout, so a --json consumer had nothing to parse.
it('reports an inventory failure as a finding with its evidence', async () => {
  const io = commandIoFor({}, [], [])
  io.inventory = () => {
    throw new InventoryError('vitest could not list the suite', ['why'])
  }
  expect(await runCli(['check', '--json'], io)).toBe(1)
  expect((JSON.parse(io.out.join('')) as Report).findings).toEqual([
    {
      rule: 'inventory-unavailable',
      severity: 'error',
      message: 'vitest could not list the suite',
      evidence: ['why'],
    },
  ])
})

it('lets any other inventory failure through as an error', async () => {
  const io = commandIoFor({}, [], [])
  io.inventory = () => {
    throw new Error('disk on fire')
  }
  expect(await runCli(['check', '--json'], io)).toBe(3)
  expect(io.err.join('')).toBe('error: disk on fire\n')
})
