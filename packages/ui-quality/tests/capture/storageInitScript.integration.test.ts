import { describe, expect, it } from 'vitest'

import { RESTORE_STORAGE_SCRIPT } from '@/capture/RESTORE_STORAGE_SCRIPT.js'
import { storageInitScript } from '@/capture/storageInitScript.js'
import { withPage } from '@tests/withPage.js'

const viewAfterOpening = async (
  written: string,
  opened: string,
): Promise<unknown> =>
  withPage(async (page) => {
    await page.route('http://fixture.test/**', async (route) =>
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
      await page.route('http://fixture.test/**', async (route) =>
        route.fulfill({ contentType: 'text/html', body: '<p>Sales</p>' }),
      )
      await page.goto('http://fixture.test/')
      await page.evaluate(`localStorage.setItem('theme', 'dark')`)
      await page.addInitScript(
        storageInitScript('http://fixture.test/', {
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
})
