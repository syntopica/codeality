import { clippedPopover } from '@/rules/clippedPopover.js'
import { fixedOverflow } from '@/rules/fixedOverflow.js'
import { rowHeightScale } from '@/rules/rowHeightScale.js'
import { textOcclusion } from '@/rules/textOcclusion.js'
import { probePage } from '@tests/probePage.js'
import { ruleContext } from '@tests/ruleContext.js'
import { snapshotOf } from '@tests/snapshotOf.js'
import type { Browser, Page } from 'playwright'
import { chromium } from 'playwright'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const TO_BOTTOM = 'window.scrollTo(0, document.documentElement.scrollHeight)'

describe('facts read by the probe', () => {
  let browser: Browser
  let page: Page
  beforeAll(async () => {
    browser = await chromium.launch({ headless: true })
    page = await browser.newPage({ viewport: { width: 1000, height: 600 } })
  }, 60_000)
  afterAll(async () => browser.close())

  it('measures fonts alike with and without font-feature-settings', async () => {
    const measured = async (features: string) => {
      const { elements } = await probePage(
        page,
        `<style>* { font: 20px monospace; font-feature-settings: ${features} }</style>
        <main><p>1234</p><select><option>One</option></select><input placeholder="Type a name here"></main>`,
      )
      return elements.map((box) => [
        box.lineHeight,
        box.lineBoxHeight,
        box.placeholderWidth,
        box.tabularDigits,
      ])
    }
    const plain = await measured('normal')
    expect(plain.flat()).toContain(true)
    expect(await measured('"ss01" on')).toEqual(plain)
  })

  it('sizes an animated dot by its layout box, not by its current scale', async () => {
    // A negative delay holds each dot mid-way, then at scale 0.
    const dot = (delay: string) =>
      `<span style="display:block;width:12px;height:12px;animation:ping 100s linear ${delay} infinite"></span>
      <svg width="12" height="12" viewBox="0 0 24 24" style="display:block;animation:ping 100s linear ${delay} infinite"><circle cx="12" cy="12" r="12" style="transform-origin:center;animation:ping 100s linear ${delay} infinite"/></svg>`
    const { animations } = await probePage(
      page,
      `<style>@keyframes ping { from { transform: scale(0) } to { transform: scale(2) } }</style>
      <main>${dot('-50s')}${dot('0s')}</main>`,
    )
    expect(animations.map(({ width, height }) => [width, height])).toEqual(
      Array.from({ length: 6 }, () => [12, 12]),
    )
  })

  it('reads the color-scheme of the meta tag when the CSS sets none', async () => {
    const scheme = async (head: string) =>
      (await probePage(page, `${head}<main></main>`)).rootColorScheme
    const meta = '<meta name="color-scheme" content="dark">'
    expect(await scheme(meta)).toBe('dark')
    expect(
      await scheme(`${meta}<style>:root{color-scheme:light}</style>`),
    ).toBe('light')
    expect(await scheme('')).toBe('normal')
  })

  it('resolves a light-dark() token in the scheme of the capture', async () => {
    const token = async (colorScheme: 'light' | 'dark') => {
      await page.emulateMedia({ colorScheme })
      const { variables } = await probePage(
        page,
        '<style>:root { color-scheme: light dark; --brand-bg: light-dark(#fff, #111) }</style><main></main>',
      )
      return variables['--brand-bg']
    }
    expect(await token('dark')).toEqual([17, 17, 17, 1])
    expect(await token('light')).toEqual([255, 255, 255, 1])
    await page.emulateMedia({ colorScheme: null })
  })

  it('does not stretch a checkbox to the corner by its hidden label', async () => {
    const { elements } = await probePage(
      page,
      `<main style="padding:200px"><input type="checkbox" id="box" style="width:20px;height:20px">
      <label for="box" style="display:none">Select row</label></main>`,
    )
    const box = elements.find(({ tag }) => tag === 'input')
    expect([box?.tapWidth, box?.tapHeight]).toEqual([20, 20])
  })

  it('judges a menu by the boxes that really clip it', async () => {
    const MENU =
      '<ul role="menu" style="position:absolute;top:20px;left:0;width:100px;height:200px;margin:0"><li>Edit</li></ul>'
    const clipped = await probePage(
      page,
      `<main><div id="card" style="overflow:hidden;height:60px"><div style="position:relative;height:0">${MENU}</div></div></main>`,
    )
    const shown = await probePage(
      page,
      `<main><div style="position:relative;height:400px"><div style="overflow:hidden;height:60px">${MENU}</div></div></main>`,
    )
    const messages = [clipped, shown].map((probed) =>
      clippedPopover(snapshotOf([], probed), ruleContext()).map(
        ({ message }) => message,
      ),
    )
    expect(messages).toEqual([[expect.stringContaining('div#card')], []])
  })

  it('reads pinned boxes against the window once the page has scrolled', async () => {
    const withSidebar = (height: number) =>
      `<body style="margin:0"><main style="height:1500px">Text</main><aside style="position:fixed;top:0;left:0;width:200px;height:${String(height)}px">Menu</aside></body>`
    const fits = await probePage(page, withSidebar(600), TO_BOTTOM)
    const tall = await probePage(page, withSidebar(700), TO_BOTTOM)
    expect(fits.scrollY).toBe(900)
    expect(fixedOverflow(snapshotOf([], fits), ruleContext())).toEqual([])
    expect(
      fixedOverflow(snapshotOf([], tall), ruleContext())[0]?.message,
    ).toContain('the last 100px are unreachable')
  })

  it('tells text a fixed bar always covers from text it covers in passing', async () => {
    const rows = Array.from(
      { length: 50 },
      (_, index) => `<p style="margin:0;height:30px">Row ${String(index)}</p>`,
    ).join('')
    const covered = async (edge: string) => {
      const probed = await probePage(
        page,
        `<body style="margin:0"><main style="padding-top:60px">${rows}</main><div style="position:fixed;${edge}:0;left:0;right:0;height:60px;background:#000"></div></body>`,
        TO_BOTTOM,
      )
      return textOcclusion(snapshotOf([], probed), ruleContext()).length
    }
    expect(await covered('top')).toBe(0)
    expect(await covered('bottom')).toBe(2)
  })

  it('leaves out rows whose cells wrap or stack inside a child element', async () => {
    const row = (name: string) =>
      `<tr><td style="padding:4px;width:120px">${name}</td><td>1</td></tr>`
    const plain = row('<a href="#">Short</a>').repeat(4)
    const faults = async (last: string) =>
      rowHeightScale(
        snapshotOf(
          [],
          await probePage(
            page,
            `<main><table style="width:200px;table-layout:fixed">${plain}${row(last)}</table></main>`,
          ),
        ),
        ruleContext(),
      ).length
    expect(await faults('<a href="#">A name long enough to wrap</a>')).toBe(0)
    expect(await faults('<div>Name</div><small>a@b.example</small>')).toBe(0)
    expect(await faults('<div style="height:60px">Name</div>')).toBe(1)
  })
})
