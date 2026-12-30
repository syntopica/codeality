import { describe, expect, it } from 'vitest'

import { RESTORE_STORAGE_SCRIPT } from '@/capture/RESTORE_STORAGE_SCRIPT.js'
import { storageInitScript } from '@/capture/storageInitScript.js'
import { withPage } from '@tests/withPage.js'

const SITE = 'http://fixture.test/'

const viewAfterOpening = async (
  written: string,
  opened: string,
): Promise<unknown> =>
  withPage(async (page) => {
    await page.route(`${SITE}**`, async (route) =>
      route.fulfill({ contentType: 'text/html', body: '<p>Sales</p>' }),
    )
    await page.addInitScript(
      storageInitScript(`http://fixture.test${written}`, { view: 'sales' }),
    )
    await page.goto(`http://fixture.test${opened}`)
    return page.evaluate(`localStorage.getItem('view')`)
  })

describe('storageInitScript', () => {
  it.each(['/búsqueda', '/monthly sales', '/sales?name=José#totals'])(
    'writes the entries of %s',
    async (path) => {
      expect(await viewAfterOpening(path, path)).toBe('sales')
    },
  )
  it('writes nothing on another route', async () => {
    expect(await viewAfterOpening('/búsqueda', '/busqueda')).toBeNull()
  })
  it('gives a key back the value it had before the route', async () => {
    const restored = await withPage(async (page) => {
      await page.route(`${SITE}**`, async (route) =>
        route.fulfill({ contentType: 'text/html', body: '<p>Sales</p>' }),
      )
      await page.goto(SITE)
      await page.evaluate(`localStorage.setItem('theme', 'dark')`)
      await page.addInitScript(
        storageInitScript(SITE, {
          theme: 'light',
          view: 'sales',
        }),
      )
      await page.reload()
      await page.reload()
      await page.evaluate(RESTORE_STORAGE_SCRIPT)
      return page.evaluate(
        `[localStorage.getItem('theme'), localStorage.getItem('view')]`,
      )
    })
    expect(restored).toEqual(['dark', null])
  })
  it('keeps what it replaced when the page loses its sessionStorage', async () => {
    const restored = await withPage(async (page) => {
      await page.route(`${SITE}**`, async (route) =>
        route.fulfill({ contentType: 'text/html', body: '<p>Sales</p>' }),
      )
      await page.addInitScript(storageInitScript(SITE, { view: 'sales' }))
      await page.goto(SITE)
      // What a redirect did under load, before the browser had stored it.
      await page.evaluate(`sessionStorage.clear()`)
      await page.evaluate(RESTORE_STORAGE_SCRIPT)
      return page.evaluate(`({ ...localStorage })`)
    })
    expect(restored).toEqual({})
  })
})
