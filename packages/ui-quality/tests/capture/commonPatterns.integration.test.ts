import { probeSource } from '@/capture/probeSource.js'
import type { ProbeResult } from '@/model/ProbeResult.js'
import { controlInset } from '@/rules/controlInset.js'
import { emptyDialog } from '@/rules/emptyDialog.js'
import { nestedCards } from '@/rules/nestedCards.js'
import { textClipped } from '@/rules/textClipped.js'
import { textCramped } from '@/rules/textCramped.js'
import { ruleContext } from '@tests/ruleContext.js'
import { snapshotOf } from '@tests/snapshotOf.js'
import { chromium } from 'playwright'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const CARD =
  'width:400px;padding:16px;border-radius:12px;border:1px solid #d1d5db'
const TILE = 'padding:10px;border-radius:8px;background:#dbeafe'
const FIELD =
  '<input style="display:block;box-sizing:border-box;width:100%;height:40px;border:1px solid #9ca3af">'
const slides = (offset: number) =>
  `<div style="width:400px;overflow:hidden"><div style="display:flex;transform:translateX(${String(offset)}px)">
    <div style="flex:0 0 400px">First slide</div><div id="next" style="flex:0 0 400px">Second slide</div></div></div>`
const avatar = (radius: string) =>
  `<div id="avatar" style="display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:${radius};background:#1d4ed8;color:#fff;font:12px sans-serif">MW</div>`
const drawer = (content: string) =>
  `<div id="drawer" role="dialog">${content}<button aria-label="Close">x</button></div>`

const CASES = [
  ['a carousel at rest', textClipped, slides(0), []],
  ['a slide cut in half', textClipped, slides(-200), ['div', 'div#next']],
  [
    'a white wrapper on a white page',
    controlInset,
    `<div style="background:#fff">${FIELD}</div>`,
    [],
  ],
  [
    'a grey bar',
    controlInset,
    `<div style="background:#e5e7eb">${FIELD}</div>`,
    ['input'],
  ],
  [
    'an icon tile in a card',
    nestedCards,
    `<div id="card" style="${CARD}"><div style="${TILE};width:20px"><svg width="20" height="20"></svg></div></div>`,
    [],
  ],
  [
    'a card in a card',
    nestedCards,
    `<div id="card" style="${CARD}"><div style="${TILE}"><svg width="20" height="20"></svg><p>Orders</p></div></div>`,
    ['div#card'],
  ],
  ['initials in a circle', textCramped, avatar('50%'), []],
  ['the same box as a square', textCramped, avatar('4px'), ['div#avatar']],
  [
    'a drawer of role-based items',
    emptyDialog,
    drawer('<div role="menuitem">Profile</div>'),
    [],
  ],
  [
    'a drawer of checkboxes',
    emptyDialog,
    drawer('<label><input type="checkbox"> Paid</label>'),
    [],
  ],
  [
    'a drawer with only its close button',
    emptyDialog,
    drawer('<p>Menu</p>'),
    ['div#drawer'],
  ],
] as const

describe('rules on common interface patterns', () => {
  let browser: Awaited<ReturnType<typeof chromium.launch>>
  beforeAll(async () => {
    browser = await chromium.launch({ headless: true })
  })
  afterAll(async () => {
    await browser.close()
  })

  it.each(CASES)('%s', async (_name, rule, html, expected) => {
    const page = await browser.newPage({
      viewport: { width: 800, height: 600 },
    })
    try {
      await page.setContent(`<!doctype html><main>${html}</main>`)
      const probe = await page.evaluate<ProbeResult>(
        `(${probeSource()})('main')`,
      )
      const subjects = rule(
        snapshotOf(probe.elements, { rootBackgrounds: probe.rootBackgrounds }),
        ruleContext(),
      ).map((finding) => finding.subject.split(' > ').at(-1))
      expect(subjects).toEqual(expected)
    } finally {
      await page.close()
    }
  })
})
