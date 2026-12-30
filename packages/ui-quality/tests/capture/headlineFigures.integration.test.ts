import { describe, expect, it } from 'vitest'

import { HEADLINE_FIGURES } from '@/capture/HEADLINE_FIGURES.js'
import type { HeadlineFigure } from '@/model/HeadlineFigure.js'

import { withPage } from '../withPage.js'

const figuresOf = async (body: string): Promise<HeadlineFigure[]> =>
  withPage(async (page) => {
    await page.setContent(`
      <style>
        .big { display: inline-block; width: 40px; height: 40px; font-size: 32px }
        .before::before { content: '*' }
        .painted { background: #1d4ed8 }
      </style>
      <main>${body}</main>`)
    return page.evaluate<HeadlineFigure[]>(`(${HEADLINE_FIGURES})('main')`)
  })

const panel = (inside: string): string =>
  `<section><h2>Revenue</h2>${inside}</section>`

describe('HEADLINE_FIGURES', () => {
  it('takes an empty box for a figure only when nothing else fills it', async () => {
    const blank = [{ label: 'Revenue', blank: true }]
    for (const caption of ['', '<p>vs. last 30 days</p>', '<p>+5%</p>'])
      expect(
        await figuresOf(panel(`<span class="big"></span>${caption}`)),
      ).toEqual(blank)
    for (const beside of [
      '<span class="big"></span><p>1,200</p>',
      '<span class="big before"></span>',
      '<span class="big painted"></span>',
      '<span class="big" role="img" aria-label="Chart"></span>',
    ])
      expect(await figuresOf(panel(beside))).toEqual([])
  }, 60_000)
})
