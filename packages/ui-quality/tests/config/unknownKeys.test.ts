import { describe, expect, it } from 'vitest'

import { configFromDocument } from '@/config/configFromDocument.js'
import { ConfigError } from '@syntopica/gate-kit/ConfigError'

const DOCUMENT = { baseUrl: 'https://x.test', routes: ['/'] }

describe('unknown keys', () => {
  it.each([
    ['palete', { palete: {} }],
    ['palette.color', { palette: { colors: ['#fff'], color: [] } }],
    ['auth.loginpath', { auth: { loginpath: '/in' } }],
    ['routes[0].waitfor', { routes: [{ path: '/', waitfor: 'ul' }] }],
    [
      'viewports[0].textscale',
      { viewports: [{ width: 1, height: 1, textscale: 2 }] },
    ],
    ['axe.timeout', { axe: { timeout: 5 } }],
    ['rules.content-widht', { rules: { 'content-widht': {} } }],
    [
      'rules.content-width.minratio',
      { rules: { 'content-width': { minratio: 0.5 } } },
    ],
    [
      'disable[0].selectr',
      { disable: [{ rule: 'contrast', selectr: '.a', reason: 'r' }] },
    ],
  ])('rejects %s by its name', (key, sections) => {
    const read = (): unknown => configFromDocument({ ...DOCUMENT, ...sections })
    expect(read).toThrow(ConfigError)
    expect(read).toThrow(`unknown key "${key}"`)
  })
  it('accepts every rule that takes options', () => {
    const names = [
      'row-misaligned',
      'control-inset',
      'control-row-ragged',
      'edge-misaligned',
      'content-width',
      'palette',
      'slow-request',
      'z-index-sprawl',
    ]
    const rules = Object.fromEntries(names.map((name) => [name, {}]))
    expect(() => configFromDocument({ ...DOCUMENT, rules })).not.toThrow()
  })
})
