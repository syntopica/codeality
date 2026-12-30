import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { chromium } from 'playwright'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { runCli } from '../src/cli/runCli.js'

const root = mkdtempSync(join(tmpdir(), 'codeality-ui-pdf-'))

const line = (left: number, top: number, text: string): string =>
  `<div style="position:absolute;left:${String(left)}px;top:${String(top)}px;white-space:nowrap">${text}</div>`

const amount = (top: number, text: string): string =>
  `<div style="position:absolute;right:80px;top:${String(top)}px">${text}</div>`

const INVOICE = [
  line(80, 80, 'Invoice 2041'),
  line(80, 110, 'Alder Workshop'),
  line(80, 140, 'Oak shelf'),
  line(80, 170, 'Total due'),
  amount(140, '9.00'),
  amount(170, '1,240.00'),
].join('')

const DOCUMENTS = {
  clean: INVOICE,
  overlap: `${INVOICE}${line(100, 173, 'Paid in full')}`,
  margin: `${INVOICE}${line(4, 400, 'Terms apply')}${line(-4, 500, 'Reference 77812')}`,
  drift: `${INVOICE}${line(83, 230, 'Bank transfer details')}`,
  long: line(
    4,
    40,
    'Payment is due within thirty days of the order number shown',
  ),
  // A table prints its cells a padding in from the text around it.
  padded: `<div style="padding:80px"><h1 style="margin:0">Invoice</h1><p>Alder Workshop</p><p>Oak shelf order</p><p>Due in ten days</p><table cellpadding="3" cellspacing="0"><tr><td>Oak shelf</td></tr><tr><td>Ash stool with a leather seat</td></tr></table></div>`,
}

beforeAll(async () => {
  const browser = await chromium.launch()
  const page = await browser.newPage()
  for (const [name, body] of Object.entries(DOCUMENTS)) {
    await page.setContent(
      `<body style="margin:0;font:14px sans-serif">${body}</body>`,
    )
    await page.pdf({
      path: join(root, `${name}.pdf`),
      width: '600px',
      height: '800px',
    })
  }
  // A running footer of the browser's own, on one page and on two.
  for (const [name, pageCount] of [
    ['footer', 1],
    ['footers', 2],
  ] as const) {
    await page.setContent(
      `<body style="margin:0;font:14px sans-serif">${Array.from({ length: pageCount }, () => '<div style="padding:40px;break-after:page">Terms of the order</div>').join('')}</body>`,
    )
    await page.pdf({
      path: join(root, `${name}.pdf`),
      width: '600px',
      height: '800px',
      margin: { top: '40px', bottom: '40px' },
      displayHeaderFooter: true,
      headerTemplate: `<div style="font-size:8px;padding-left:40px">${pageCount > 1 ? 'Alder Workshop' : ''}</div>`,
      footerTemplate:
        '<div style="font-size:8px;width:100%;text-align:center">Page <span class="pageNumber"></span></div>',
    })
  }
  await browser.close()
  // A font named and not carried, which a browser never writes.
  writeFileSync(
    join(root, 'bare.pdf'),
    `%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 300]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj
4 0 obj<</Length 44>>stream
BT /F1 12 Tf 40 150 Td (Hello invoice) Tj ET
endstream
endobj
5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj
trailer<</Root 1 0 R>>
%%EOF`,
  )
  // A scanned page: its OCR text is in the file and never printed.
  writeFileSync(
    join(root, 'scan.pdf'),
    `%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 300]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj
4 0 obj<</Length 96>>stream
BT 3 Tr /F1 12 Tf 2 150 Td (Scanned words) Tj ET
q BT 3 Tr /F1 12 Tf 4 151 Td (More words) Tj ET Q
endstream
endobj
5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj
trailer<</Root 1 0 R>>
%%EOF`,
  )
  // Encrypted with a password nobody gives: the hashes match nothing.
  writeFileSync(
    join(root, 'locked.pdf'),
    `%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 300]>>endobj
4 0 obj<</Filter/Standard/V 1/R 2/P -4/O<${'1a'.repeat(32)}>/U<${'2b'.repeat(32)}>>>endobj
trailer<</Root 1 0 R/Encrypt 4 0 R/ID[<${'3c'.repeat(16)}><${'3c'.repeat(16)}>]>>
%%EOF`,
  )
}, 120_000)

afterAll(() => {
  rmSync(root, { recursive: true, force: true })
})

const run = async (...names: string[]) => {
  let out = ''
  const code = await runCli(
    ['pdf', '--json', ...names.map((name) => `${name}.pdf`)],
    {
      root,
      stdout: (text) => (out += text),
      stderr: (text) => (out += text),
    },
  )
  return { code, out }
}

describe('codeality-ui pdf', () => {
  it('reports each defect with its page and text', async () => {
    const { code, out } = await run('overlap', 'margin', 'drift', 'bare')
    const { findings } = JSON.parse(out) as {
      findings: {
        rule: string
        route: string
        screens: string[]
        subject: string
      }[]
    }
    expect(code).toBe(1)
    expect(
      findings.map(
        ({ route, rule, screens, subject }) =>
          `${route} ${screens.join()} ${rule}: ${subject}`,
      ),
    ).toEqual([
      'overlap.pdf page 1 pdf-text-overlap: Total due / Paid in full',
      'margin.pdf page 1 pdf-text-margin: Terms apply',
      'margin.pdf page 1 pdf-text-off-page: Reference 77812',
      'drift.pdf page 1 pdf-left-drift: Bank transfer details',
      'bare.pdf page 1 pdf-font-not-embedded: Helvetica',
    ])
  })

  it('leaves a clean invoice alone', async () => {
    expect((await run('clean')).code).toBe(0)
  })

  it('takes a left edge that two runs share for a column of its own', async () => {
    expect((await run('padded')).code).toBe(0)
  })

  it('does not measure invisible text, and says a page has none', async () => {
    const { code, out } = await run('scan')
    expect(code).toBe(0)
    expect(out).toContain('scan.pdf page 1: no text to measure')
  })

  it('leaves a running header and a page number in the margin alone', async () => {
    const { code, out } = await run('footer', 'footers')
    expect(out).toContain('"findings": []')
    expect(code).toBe(0)
  })

  it('quotes only the start of a long run', async () => {
    const { out } = await run('long')
    expect(out).toContain('"subject": "Payment is due within thirty da…"')
    expect(out).not.toContain('order number')
  })

  it('keeps the findings of the other inputs, and names each unreadable one', async () => {
    const { code, out } = await run('locked', 'drift', 'missing')
    expect(code).toBe(2)
    expect(out).toContain('Bank transfer details')
    expect(out).toMatch(/cannot read locked\.pdf: PasswordException/)
    expect(out).toContain('cannot read missing.pdf')
  })

  it('refuses a file it cannot read', async () => {
    expect((await run('missing')).code).toBe(2)
  })
})
