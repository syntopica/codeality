import { probeSource } from '@/capture/probeSource.js'
import type { ProbeResult } from '@/model/ProbeResult.js'
import { edgeMisaligned } from '@/rules/edgeMisaligned.js'
import { raggedColumn } from '@/rules/raggedColumn.js'
import type { Rule } from '@/rules/Rule.js'
import { unbreakableOverflow } from '@/rules/unbreakableOverflow.js'
import { ruleContext } from '@tests/ruleContext.js'
import { snapshotOf } from '@tests/snapshotOf.js'
import { type Browser, chromium } from 'playwright'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const BASE =
  '*{box-sizing:border-box}body{margin:0;font:14px/20px sans-serif;color:#111827;background:#fff}'

let browser: Browser
beforeAll(async () => {
  browser = await chromium.launch({ headless: true })
})
afterAll(async () => {
  await browser.close()
})

const messagesOf = async (
  rule: Rule,
  width: number,
  css: string,
  body: string,
): Promise<string[]> => {
  const page = await browser.newPage({ viewport: { width, height: 900 } })
  try {
    await page.setContent(
      `<!doctype html><html lang="en"><style>${BASE}${css}</style><body>${body}</body></html>`,
    )
    const probe = await page.evaluate<ProbeResult>(`(${probeSource()})('main')`)
    const snapshot = snapshotOf(probe.elements, {
      viewportWidth: width,
      viewportHeight: 900,
      rootBackgrounds: probe.rootBackgrounds,
    })
    return rule(snapshot, ruleContext()).map((finding) => finding.message)
  } finally {
    await page.close()
  }
}

describe('ragged-column on boxes sized by their content', () => {
  const css = `main{display:flex;flex-direction:column;gap:16px;padding:24px}
    main>p{margin:0;padding:16px;border:1px solid #d1d5db;border-radius:8px}
    .tabs{display:inline-flex;align-self:flex-start;padding:4px;background:#e5e7eb;border-radius:8px}
    .tabs button{border:0;padding:4px 12px;background:none;font:inherit}
    .equal button{flex:1;padding:4px 40px;white-space:nowrap}
    .avatar{display:flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:50%;background:#cbd5e1}
    .card{width:60%;padding:16px;border:1px solid #d1d5db;border-radius:8px}
    .capped{width:auto;max-width:672px}
    .fit{display:inline-flex;align-self:flex-start;align-items:center;gap:8px;width:auto}
    .tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;width:auto;max-width:384px}
    .tiles div{height:96px;background:#e5e7eb}
    .split{display:flex;justify-content:space-between}`
  const tabs =
    '<button>Overview</button><button>Invoices <b>3</b></button><button>Settings</button>'
  const on = async (block: string) =>
    messagesOf(
      raggedColumn,
      1440,
      css,
      `<main>${block}<p>All entries of the year</p></main>`,
    )
  it.each([
    ['a tab list', `<div role="tablist" class="tabs">${tabs}</div>`],
    [
      'a tab list at a share',
      `<div role="tablist" class="tabs" style="width:60%">${tabs}</div>`,
    ],
    [
      'a square tile',
      '<div class="avatar" style="width:64px;height:64px;border-radius:8px">AB</div>',
    ],
    ['the same box without a role', `<div class="tabs">${tabs}</div>`],
    ['equal segments', `<div class="tabs equal">${tabs}</div>`],
    [
      'a chip with an avatar',
      '<div class="card fit"><div class="avatar">AB</div><span>Sample name</span></div>',
    ],
    ['an avatar with initials', '<div class="avatar">AB</div>'],
  ])('accepts %s', async (_name, block) => {
    expect(await on(block)).toEqual([])
  })
  it.each([
    ['a capped card', '<div class="card capped">Total of the month</div>'],
    ['a card at a share', '<div class="card">Total of the month</div>'],
    [
      'a card whose row reaches both edges',
      '<div class="card split"><span>Total</span><button>Edit</button></div>',
    ],
    [
      'a capped card of stretched tiles',
      '<div class="card tiles"><div>A</div><div>B</div><div>C</div></div>',
    ],
    [
      'a card with a stretched field',
      '<div class="card"><input style="width:100%"></div>',
    ],
    [
      'a track of stretched tabs',
      `<div class="tabs equal" style="width:60%">${tabs}</div>`,
    ],
  ])('still reports %s', async (_name, block) => {
    expect(await on(block)).toHaveLength(1)
  })
})

describe('edge-misaligned beside a sidebar in the page', () => {
  const css = `header{display:flex;justify-content:space-between;padding:16px 24px}
    .row{display:flex;align-items:flex-start}
    aside{width:200px;padding:24px}main{flex:1;padding:24px}
    .list{border:1px solid #d1d5db}`
  const on = async (
    aside: string,
    header = '<a href="/">Home</a><a href="/me">Account</a>',
    extra = '',
  ) =>
    messagesOf(
      edgeMisaligned,
      1280,
      css + extra,
      `<header>${header}</header><div class="row">${aside}<main><div class="list">Entries</div></main></div>`,
    )
  it.each(['static', 'sticky'])('accepts a %s aside', async (position) => {
    expect(
      await on(
        `<aside style="position:${position};top:0"><a href="/a">Entries</a></aside>`,
      ),
    ).toEqual([])
  })
  it('still reports the offset an empty spacer leaves', async () => {
    expect(await on('<aside></aside>')).toEqual([
      expect.stringContaining('200px on the left'),
    ])
  })
  it('still compares a header that starts beside the sidebar', async () => {
    expect(
      await on(
        '<aside><a href="/a">Entries</a></aside>',
        undefined,
        'header{margin-left:200px;padding-left:48px}',
      ),
    ).toEqual([expect.stringContaining('24px on the left')])
  })
  it.each(['left:-9999px;top:0', 'left:0;top:-40px'])(
    'reports the left side past a skip link at %s',
    async (place) => {
      expect(
        await on(
          '',
          `<a href="#m" style="position:absolute;${place}">Skip to content</a><a href="/">Home</a><a href="/me">Account</a>`,
          'main{padding:24px 48px}',
        ),
      ).toEqual([
        expect.stringContaining('24px on the left and 24px on the right'),
      ])
    },
  )
})

describe('unbreakable-overflow in a strip of links', () => {
  const css = `main{padding:16px}.tabs{overflow-x:auto;white-space:nowrap}
    .tabs a{display:inline-block;padding:8px 24px}
    ul{display:flex;list-style:none;margin:0;padding:0}
    .panel{width:120px;overflow-y:auto;border:1px solid #d1d5db}`
  const word = 'Umsatzsteuervoranmeldung'
  const links = ['Belege', 'Kontoauszug', 'Auswertungen', word]
  const strip = links.map((text) => `<a href="/x">${text}</a>`)
  const on = async (body: string) =>
    messagesOf(unbreakableOverflow, 390, css, `<main>${body}</main>`)
  it.each([
    ['links', strip.join(' ')],
    ['a list', `<ul>${strip.map((link) => `<li>${link}</li>`).join('')}</ul>`],
  ])('accepts %s scrolled sideways', async (_name, items) => {
    expect(await on(`<nav class="tabs">${items}</nav>`)).toEqual([])
  })
  it.each([
    ['text', `<div class="panel"><p>${word}</p></div>`],
    ['one link', `<div class="panel"><a href="/x">${word}</a></div>`],
    [
      'stacked links',
      `<div class="panel"><a href="/x">Belege</a> <a href="/x">${word}</a></div>`,
    ],
    [
      'a strip with text above it',
      `<div class="tabs"><p>Bereiche</p><div>${strip.join(' ')}</div></div>`,
    ],
    [
      'cards narrower than the word',
      `<div class="tabs"><ul><li><a href="/x" style="width:300px">Belege</a></li><li><a href="/x" style="width:120px"><span>${word}</span></a></li></ul></div>`,
    ],
  ])('still reports a long word in a panel of %s', async (_name, body) => {
    expect(await on(body)).toEqual([expect.stringContaining(word)])
  })
})
