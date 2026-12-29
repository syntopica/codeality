import { describe, expect, it } from 'vitest'

import { findingsFrom } from '@/check/findingsFrom.js'
import { configFromDocument } from '@/config/configFromDocument.js'
import type { ElementBox } from '@/model/ElementBox.js'
import type { PageSnapshot } from '@/model/PageSnapshot.js'
import { elementBox } from '@tests/elementBox.js'
import { ruleContext } from '@tests/ruleContext.js'
import { snapshotOf } from '@tests/snapshotOf.js'

const config = configFromDocument({
  baseUrl: 'http://localhost',
  routes: [{ path: '/inbox' }],
  palette: { colors: ['#111827'] },
  disable: [
    { rule: 'palette', selector: '.vendor', reason: 'third party' },
    { rule: 'a11y/color-contrast', selector: '.vendor', reason: 'third party' },
  ],
})

const run = (elements: ElementBox[], overrides: Partial<PageSnapshot> = {}) =>
  findingsFrom(
    [
      {
        route: ruleContext().route,
        snapshot: snapshotOf(elements, overrides),
      },
    ],
    [],
    config,
  )

const red = (id: number, selector: string) =>
  elementBox({ id, selector, text: 'x', textLength: 1, color: [176, 0, 32, 1] })
const vendor = red(1, 'div.vendor > p')
const own = red(2, 'main > p')

describe('a disable selector on a grouped finding', () => {
  it.each([
    ['vendor first', [vendor, own]],
    ['own first', [own, vendor]],
  ])('keeps only the own element, %s', (_name, elements) => {
    const findings = run(elements).filter(({ rule }) => rule === 'palette')
    expect(findings.map(({ subject }) => subject)).toEqual(['main > p'])
    expect(findings[0]?.message).not.toContain('more like it')
  })

  it('filters the elements of an axe violation one by one', () => {
    const node = (target: string) => ({ target, summary: 'low contrast' })
    const axe = [
      {
        id: 'color-contrast',
        impact: 'serious',
        help: 'Contrast',
        nodes: [node('.vendor p'), node('main p')],
      },
    ]
    const [finding] = run([], { axe })
    expect(finding?.subject).toBe('main p')
    expect(finding?.measurements?.[0]?.observed).toBe(1)
  })
})
