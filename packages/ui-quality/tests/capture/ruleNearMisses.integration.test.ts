import type { Browser } from 'playwright'
import { chromium } from 'playwright'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { probeSource } from '@/capture/probeSource.js'
import type { ProbeResult } from '@/model/ProbeResult.js'
import { bareUrl } from '@/rules/bareUrl.js'
import { duplicateNavIcon } from '@/rules/duplicateNavIcon.js'
import { emptyDialog } from '@/rules/emptyDialog.js'
import { grayOnColor } from '@/rules/grayOnColor.js'
import { headingRhythm } from '@/rules/headingRhythm.js'
import { iconContrast } from '@/rules/iconContrast.js'
import { labelWrap } from '@/rules/labelWrap.js'
import { lineLength } from '@/rules/lineLength.js'
import { mixedIconFamily } from '@/rules/mixedIconFamily.js'
import { moneyWithoutUnit } from '@/rules/moneyWithoutUnit.js'
import { numericAlignment } from '@/rules/numericAlignment.js'
import { placeholderAsLabel } from '@/rules/placeholderAsLabel.js'
import type { Rule } from '@/rules/Rule.js'
import { subjectsOf } from '@tests/subjectsOf.js'

const FIGURES = ['1.250,00', '87,50', '12.004,10', '3,00']
const table = (cell: (figure: string) => string, attributes = '') =>
  `<table ${attributes} style="width:600px;font-variant-numeric:tabular-nums">${FIGURES.map((figure) => `<tr><td>Coffee</td>${cell(figure)}</tr>`).join('')}</table>`
const flexCell = (justify: string) => (figure: string) =>
  `<td><div style="display:flex;justify-content:${justify}">${figure}</div></td>`
const list = (sign: string) =>
  `<ul>${FIGURES.map((figure) => `<li><span>Coffee</span> ${sign}<span>${figure}</span></li>`).join('')}</ul>`
const grey = (style: string) =>
  `<section style="background:#2563eb"><p style="color:#808080;${style}">Upgrade</p></section>`
const kicker = (gap: number) =>
  `<p style="margin:0">Body text.</p><div style="font-size:13px;margin:${String(gap)}px 0 8px">Pricing</div><h2 style="margin:0 0 16px">Plans</h2>`.repeat(
    2,
  ) + '<p style="margin:0">Body text.</p>'
const star = (style: string) =>
  `<svg width="20" height="20" viewBox="0 0 20 20" style="${style}"><path d="M10 1l3 6 6 1-4 5 1 6-6-3z"/></svg>`
const FILLED = 'fill:gold'
const OUTLINED = 'fill:none;stroke:gold'
const square = `<svg width="20" height="20" viewBox="0 0 20 20" style="${OUTLINED}"><path d="M2 2h16v16h-16z"/></svg>`

const CASES: [string, Rule, string, string][] = [
  [
    'numeric-alignment in flex cells',
    numericAlignment,
    table(flexCell('flex-start')),
    table(flexCell('flex-end')),
  ],
  [
    'numeric-alignment on a right-to-left table',
    numericAlignment,
    table((figure) => `<td style="text-align:end">${figure}</td>`, 'dir="rtl"'),
    table(
      (figure) => `<td style="text-align:start">${figure}</td>`,
      'dir="rtl"',
    ),
  ],
  [
    'money-without-unit',
    moneyWithoutUnit,
    list(''),
    list('<span>€</span>&nbsp;'),
  ],
  [
    'money-without-unit with the sign in the text of the row',
    moneyWithoutUnit,
    list('').replaceAll('Coffee', '12 €'),
    `<ul>${FIGURES.map((figure) => `<li>Coffee <b>${figure}</b> €</li>`).join('')}</ul>`,
  ],
  [
    'gray-on-color',
    grayOnColor,
    grey(''),
    grey('background-image:linear-gradient(#fff,#fff)'),
  ],
  ['heading-rhythm', headingRhythm, kicker(8), kicker(96)],
  [
    'line-length',
    lineLength,
    `<p style="width:1200px">${'A long paragraph that wraps. '.repeat(20)}</p>`,
    '<p style="width:1200px">Example Ltd<br>1 Sample Street<br>Sampletown</p>',
  ],
  [
    'line-length with most of the text in a child',
    lineLength,
    `<p style="width:900px">By <b>${'words that run on '.repeat(7)}</b> and then a few more to end.</p>`,
    '<p style="width:1200px">Example Ltd<br>1 Sample Street <a href="#">map</a><br>Sampletown</p>',
  ],
  [
    'bare-url',
    bareUrl,
    '<p>See https://example.com/docs</p>',
    '<pre><code>curl https://api.example.com/v1/users</code></pre>',
  ],
  [
    'mixed-icon-family',
    mixedIconFamily,
    `<div>${star(FILLED)}${square}</div>`,
    `<div>${star(FILLED).repeat(4)}${star(OUTLINED)}</div>`,
  ],
  [
    'placeholder-as-label on a plain text search box',
    placeholderAsLabel,
    '<input type="text" placeholder="Email">',
    '<input type="text" placeholder="Search customers…"><br><input aria-label="Filtrar pedidos" placeholder="Nombre">',
  ],
]

const FORM_LABELS = [
  'Billing contact email',
  'Company legal name',
  'Preferred invoice language',
]
const labelRows = (value: string) =>
  `<div style="width:600px">${FORM_LABELS.map((label) => `<div style="display:flex"><label style="width:110px">${label}</label><div style="flex:1">${value}</div></div>`).join('')}</div>`
const progressTable = `<table style="width:600px">${FORM_LABELS.map((label) => `<tr><td style="width:110px">${label}</td><td><div style="background:#ddd;height:8px"><div style="background:#06c;width:40%;height:8px"></div></div></td></tr>`).join('')}</table>`
CASES.push(
  [
    'label-wrap beside a full-width input',
    labelWrap,
    labelRows('Ready'),
    labelRows('<input style="width:100%">'),
  ],
  [
    'label-wrap beside a progress bar',
    labelWrap,
    labelRows('Ready'),
    progressTable,
  ],
)

const footerLink = (fill: string) =>
  `<footer style="background:#111"><a href="#" style="color:#222" aria-label="Home"><svg width="24" height="24" viewBox="0 0 24 24"><defs><path d="M0 0" fill="#fff"/></defs><path d="M2 2h20v20H2z" fill="${fill}"/></svg></a></footer>`
CASES.push(
  [
    'icon-contrast of a fixed fill on a dark footer',
    iconContrast,
    footerLink('currentColor'),
    footerLink('#fff'),
  ],
  [
    'icon-contrast of a pale fixed fill under a dark color',
    iconContrast,
    footerLink('#181818'),
    footerLink('url(#brand)'),
  ],
)

const CROSS =
  '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 2l12 12M14 2L2 14" stroke="currentColor"/></svg>'
const drawer = (inside: string) =>
  `<div role="dialog" style="position:relative;width:400px;height:300px">${inside}</div>`
const corner = (button: string) =>
  drawer(`<div style="text-align:right">${button}</div>`)
const srOnly = (text: string) =>
  `<span style="position:absolute;width:1px;height:1px;overflow:hidden">${text}</span>`
CASES.push(
  [
    'empty-dialog with a screen-reader-only close name',
    emptyDialog,
    drawer(
      `<p style="padding-top:150px"><button>${CROSS}${srOnly('Close')}</button></p>`,
    ),
    corner('<button>Save</button>'),
  ],
  [
    'empty-dialog with a close button named in German',
    emptyDialog,
    corner(`<button aria-label="Schließen">${CROSS}</button>`),
    drawer(
      `<p style="padding-top:150px"><button aria-label="Aktualisieren">${CROSS}</button></p>`,
    ),
  ],
)

const navEntries = (tag: string, attributes: string) =>
  `<nav style="width:240px">${['Sales', 'Billing'].map((name) => `<${tag} ${attributes} style="display:flex;width:240px"><svg width="16" height="16" viewBox="0 0 16 16"><path d="M6 4l4 4-4 4"/></svg>${name}</${tag}>`).join('')}</nav>`
CASES.push([
  'duplicate-nav-icon on the chevron of folding section headings',
  duplicateNavIcon,
  navEntries('a', 'href="#"'),
  navEntries('button', 'aria-expanded="false"'),
])

describe('rules on a rendered page and its near miss', () => {
  let browser: Browser
  beforeAll(async () => {
    browser = await chromium.launch({ headless: true })
  })
  afterAll(async () => {
    await browser.close()
  })
  it.each(CASES)('%s', async (_name, rule, broken, clean) => {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
    })
    const reported = async (html: string): Promise<number> => {
      await page.setContent(`<main style="font:16px Arial">${html}</main>`)
      const probe = await page.evaluate<ProbeResult>(
        `(${probeSource()})('main')`,
      )
      return subjectsOf(rule, probe.elements).length
    }
    expect(await reported(broken)).toBeGreaterThan(0)
    expect(await reported(clean)).toBe(0)
    await page.close()
  })
})
