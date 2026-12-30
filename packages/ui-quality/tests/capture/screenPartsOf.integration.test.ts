import { describe, expect, it } from 'vitest'

import { screenPartsOf } from '@/capture/screenPartsOf.js'
import type { ScreenParts } from '@/model/ScreenParts.js'

import { withPage } from '../withPage.js'

const partsOf = async (body: string): Promise<ScreenParts> =>
  withPage(async (page) => {
    await page.setContent(`<main>${body}</main>`)
    return screenPartsOf(page, 'main')
  })

const table = (rows: number): string =>
  `<table><tbody>${'<tr><td>Alder</td></tr>'.repeat(rows)}</tbody></table>`

describe('screenPartsOf', () => {
  it('does not take the wrapper of the list for the page header', async () => {
    const heights = await Promise.all(
      [1, 3, 20].map(async (rows) => {
        const parts = await partsOf(
          `<div><h1>Orders</h1><button>New</button>${table(rows)}</div>`,
        )
        return parts.headerHeight
      }),
    )
    expect(new Set(heights).size).toBe(1)
  }, 60_000)

  it('keeps a header whose breadcrumb trail is a list', async () => {
    const heightOf = async (trail: string) => {
      const parts = await partsOf(
        `<div>${trail}<h1>Orders</h1><p>All open orders</p></div>${table(3)}`,
      )
      return parts.headerHeight ?? 0
    }
    expect(await heightOf('<ol><li>Sales</li></ol>')).toBeGreaterThan(
      await heightOf(''),
    )
  }, 60_000)

  it('reads a white oklch button as white, not as the primary one', async () => {
    const parts = await partsOf(`
      <div style="display:flex;justify-content:space-between;width:900px">
        <button style="background:oklch(1 0 0)">Export</button>
        <button style="background:lab(35% 20 -60);color:white">New</button>
      </div>`)
    expect(parts.primaryPlace).toBe('right outside the header')
  }, 60_000)

  it('reads the same toolbar whatever the words of its buttons', async () => {
    const toolbarOf = async (word: string) => {
      const parts = await partsOf(
        `<h1>Sales</h1><a href="#x">${word}</a><button>${word}</button>${table(3)}`,
      )
      return parts.toolbar
    }
    expect(await toolbarOf('Nuevo presupuesto')).toBe(
      await toolbarOf('Nueva factura'),
    )
  }, 60_000)
})
