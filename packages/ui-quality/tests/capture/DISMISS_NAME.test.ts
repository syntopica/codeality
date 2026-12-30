import { describe, expect, it } from 'vitest'

import { DISMISS_NAME } from '@/capture/DISMISS_NAME.js'

describe('DISMISS_NAME', () => {
  it('matches a name that only dismisses, never one it merely starts', () => {
    const dismisses = [
      '×',
      'Cancel',
      ' Close ',
      'Clear selection',
      'Deselect all',
      'Cancelar',
      '× Close',
      'Close panel',
      'Clear (3)',
      'Clear filters',
      'Cancel changes',
      'Cancel (Esc)',
      'No, keep it',
    ]
    const acts = [
      'Cancel orders',
      'Close tickets',
      'Clear balances',
      'Cerrar facturas',
      'No show',
    ]
    expect(dismisses.filter((name) => !DISMISS_NAME.test(name))).toEqual([])
    expect(acts.filter((name) => DISMISS_NAME.test(name))).toEqual([])
  })
})
